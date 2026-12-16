/**
 * Tác vụ tạo ưu đãi từ dữ liệu chương trình, voucher và sản phẩm liên quan.
 */

/** Công cụ dữ liệu ưu đãi chạy riêng. Mặc định chỉ xem trước và không tự chạy khi khởi động. */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { additionalPicnicPromotions } from '../prisma/picnic-promotions.js';

if (!process.env.DATABASE_URL) throw new Error('Cần DATABASE_URL của đúng môi trường.');
const apply = process.argv.includes('--apply');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
/**
 * Kiểm tra voucher và đích mua sắm rồi tạo hoặc cập nhật chương trình theo chế độ chạy được chọn.
 */
async function main() {
  const now = new Date();
  await prisma.$transaction(async tx => {
    for (const proposal of additionalPicnicPromotions) {
      const { voucherCode, ...content } = proposal;
      const current = await tx.promotion.findFirst({ where: { OR: [{ id: content.id }, { title: content.title }] }, select: { id: true } });
      if (current) { console.log('GIỮ NGUYÊN chương trình đã có: ' + content.title); continue; }
      const voucher = await tx.voucher.findUnique({ where: { code: voucherCode }, select: { id: true, isActive: true, startsAt: true, endsAt: true, usageLimit: true, _count: { select: { usages: true } } } });
      const category = new URL(content.linkUrl, 'http://preview.local').searchParams.get('category')!;
      const productCount = await tx.product.count({ where: { status: 'ACTIVE', category: { code: category }, skus: { some: { status: 'ACTIVE' } } } });
      if (!voucher || !voucher.isActive || voucher.endsAt <= now || (voucher.usageLimit !== null && voucher._count.usages >= voucher.usageLimit) || productCount === 0) {
        console.log('BỎ QUA: voucher/nhóm sản phẩm chưa khả dụng: ' + content.title); continue;
      }
      console.log((apply ? 'TẠO: ' : 'DRY RUN: ') + content.title + ' | ' + voucherCode + ' | ' + content.linkUrl);
      if (apply) await tx.promotion.upsert({ where: { id: content.id }, update: {}, create: { ...content, voucherId: voucher.id, startsAt: voucher.startsAt > now ? voucher.startsAt : now, endsAt: voucher.endsAt, isActive: true } });
    }
  });
  console.log(apply ? 'Chỉ tạo chương trình mới, không sửa voucher/giá hay chương trình quản trị đã có.' : 'Chưa ghi dữ liệu. Chỉ thêm --apply sau khi PM duyệt và xác nhận môi trường.');
}
main().catch(error => { console.error(error instanceof Error ? error.message : 'Không thể tạo chương trình'); process.exitCode = 1; }).finally(() => prisma.$disconnect());
