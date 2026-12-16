/**
 * Tác vụ áp dụng kế hoạch giá giảm sau khi kiểm tra SKU và giá gốc.
 */

/** Công cụ ghi dữ liệu theo yêu cầu riêng, chỉ chạy khi được gọi rõ ràng ngoài luồng khởi động, migration và seed thông thường. */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { planSalePrices } from '../src/promotions/sale-price-plan.js';
import { picnicSalePrices } from '../prisma/picnic-sale-prices.js';

const apply = process.argv.includes('--apply');
if (!process.env.DATABASE_URL) throw new Error('Cần cấu hình DATABASE_URL của đúng môi trường trước khi xem kế hoạch.');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
/**
 * Đọc kế hoạch giá, đối chiếu dữ liệu đích và chỉ ghi khi tham số áp dụng cho phép.
 */
async function main() {
  const rows = await prisma.sku.findMany({ where: { code: { in: picnicSalePrices.map(item => item.code) } }, select: { id: true, code: true, price: true, salePrice: true, status: true, product: { select: { status: true } } } });
  const plan = planSalePrices(picnicSalePrices, rows);
  console.table(plan);
  if (!apply) { console.log('DRY RUN: chưa ghi dữ liệu. Chỉ dùng --apply sau khi PM duyệt localhost và xác nhận môi trường.'); return; }
  const updates = plan.filter(item => item.action === 'UPDATE');
  await prisma.$transaction(async tx => {
    for (const item of updates) {
      const updated = await tx.sku.updateMany({ where: { code: item.code, price: item.currentPrice!, salePrice: null, status: 'ACTIVE', product: { status: 'ACTIVE' } }, data: { salePrice: item.proposedSalePrice } });
      if (updated.count !== 1) throw new Error('Dữ liệu đã thay đổi, hủy toàn bộ cập nhật: ' + item.code);
    }
  });
  console.log('Đã cập nhật salePrice của ' + updates.length + ' SKU. Không đổi giá gốc, tồn hoặc đơn đã chốt.');
}
main().catch(error => { console.error(error instanceof Error ? error.message : 'Không thể xử lý kế hoạch giá'); process.exitCode = 1; }).finally(() => prisma.$disconnect());
