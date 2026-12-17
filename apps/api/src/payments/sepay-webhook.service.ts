import { refundPoints } from '../loyalty/loyalty.js';
/**
 * Xử lý thông báo SePay, chống trùng giao dịch và cập nhật đồng bộ thanh toán, đơn và tồn kho.
 */

import { BadRequestException, Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { randomUUID, timingSafeEqual } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Lấy các mã đơn có thể đối chiếu từ code và nội dung chuyển khoản, kể cả UUID có hoặc không có
 * dấu gạch nối.
 */
function orderCodes(code: unknown, content: unknown): string[] {
  const candidates = new Set<string>();
  for (const value of [code, content]) {
    if (typeof value !== 'string') continue;
    const s = value.trim();
    if (s) candidates.add(s);
    for (const match of s.matchAll(/(?<![a-f0-9])([a-f0-9]{8}-?[a-f0-9]{4}-?[a-f0-9]{4}-?[a-f0-9]{4}-?[a-f0-9]{12})(?![a-f0-9])/gi)) {
      const hex = match[1].replace(/-/g, '').toLowerCase();
      candidates.add(`${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`);
    }
  }
  return [...candidates];
}

@Injectable()
export class SepayWebhookService {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  /**
   * Xác thực API Key, tài khoản nhận và tiền vào, chống trùng mã giao dịch rồi khóa đơn để đối
   * chiếu và ghi nhận kết quả.
   */
  async process(authorization: string | undefined, body: Record<string, unknown>) {
    const secret = process.env.SEPAY_WEBHOOK_KEY;
    // So sánh khóa webhook với độ dài và thời gian so sánh an toàn, không tin nội dung chuyển khoản trước bước này.
    const supplied = Buffer.from(authorization ?? '', 'utf8');
    const expected = Buffer.from(`Apikey ${secret ?? ''}`, 'utf8');
    if (!secret || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) throw new UnauthorizedException('Không hợp lệ');
    const account = process.env.SEPAY_ACCOUNT_NUMBER;
    if (!account) throw new Error('Chưa cấu hình tài khoản SePay');
    if (body.transferType !== 'in' || body.accountNumber !== account) return { success: true };
    if ((typeof body.id !== 'string' && typeof body.id !== 'number') || !String(body.id).trim() ||
      (typeof body.id === 'number' && !Number.isSafeInteger(body.id)) ||
      typeof body.transferAmount !== 'number' || !Number.isSafeInteger(body.transferAmount) || body.transferAmount <= 0 || body.transferAmount > 2147483647) {
      throw new BadRequestException('Giao dịch không hợp lệ');
    }
    const txnNo = String(body.id);
    const amount = body.transferAmount;
    const codes = orderCodes(body.code, body.content);
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Ghi mã giao dịch duy nhất trước khi xử lý. Webhook lặp lại được nhận diện bằng ràng buộc dữ liệu.
        await tx.paymentWebhookEvent.create({ data: { provider: 'SEPAY', txnNo, amount, receivedCode: codes[0] ?? null, result: 'UNMATCHED' } });
        const matches = codes.length ? await tx.order.findMany({ where: { code: { in: codes } }, select: { id: true } }) : [];
        if (matches.length !== 1) return { success: true };
        const id = matches[0].id;
        await tx.$queryRaw`SELECT "id" FROM "Order" WHERE "id" = ${id} FOR UPDATE`;
        const order = await tx.order.findUnique({ where: { id }, include: { items: true } });
        if (!order) return { success: true };
        /**
         * Ghi lịch sử thay đổi trạng thái trong cùng giao dịch xử lý webhook để phục vụ đối soát.
         */
        const log = async (field: string, fromValue: string, toValue: string, note: string) => tx.orderStatusLog.create({ data: { orderId: id, field, fromValue, toValue, actorId: null, note } });
        /**
         * Lưu kết quả xử lý sự kiện webhook, kể cả trường hợp chưa khớp đơn hoặc cần đối soát.
         */
        const event = (result: string) => tx.paymentWebhookEvent.update({ where: { provider_txnNo: { provider: 'SEPAY', txnNo } }, data: { result } });
        if (amount !== order.total || order.paymentStatus === 'PAID') {
          await tx.payment.create({ data: { orderId: id, provider: 'SEPAY', referenceCode: randomUUID(), txnNo, amount, status: 'UNPAID' } });
          await log('paymentStatus', order.paymentStatus, order.paymentStatus, amount !== order.total ? 'Chuyển khoản lệch tiền: cần đối soát thủ công' : 'Giao dịch thanh toán bổ sung: cần đối soát thủ công');
          await event('RECONCILE');
          return { success: true };
        }
        const quantities = new Map<string, number>();
        for (const item of order.items) quantities.set(item.skuId, (quantities.get(item.skuId) ?? 0) + item.quantity);
        const lines = [...quantities].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
        const checkedAt = new Date();
        const overdue = order.status === 'PENDING_PAYMENT' && order.paymentStatus === 'UNPAID' && !!order.reserveExpiresAt && order.reserveExpiresAt <= checkedAt;
        if (overdue) {
          // Tác vụ hết hạn có thể chưa chạy. Cần đánh dấu hết hạn và trả lượng hàng giữ
          // dưới cùng khóa đơn hàng trước khi áp dụng chính sách thanh toán đến muộn.
          if (order.voucherCode) await tx.$queryRaw`SELECT "id" FROM "Voucher" WHERE "code" = ${order.voucherCode} FOR UPDATE`;
          for (const [skuId] of lines) await tx.$queryRaw`SELECT "id" FROM "Sku" WHERE "id" = ${skuId} FOR UPDATE`;
          for (const [skuId, qty] of lines) {
            const released = await tx.sku.updateMany({ where: { id: skuId, reserved: { gte: qty } }, data: { reserved: { decrement: qty } } });
            if (released.count !== 1) throw new Error('Không thể trả tồn kho đã giữ');
          }
          await refundPoints(tx, order);
          await tx.voucherUsage.deleteMany({ where: { orderId: id } });
          await tx.payment.updateMany({ where: { orderId: id, status: 'UNPAID' }, data: { status: 'EXPIRED' } });
          await tx.order.update({ where: { id }, data: { status: 'CANCELLED', paymentStatus: 'EXPIRED' } });
          await log('status', 'PENDING_PAYMENT', 'CANCELLED', 'EXPIRED: quá hạn giữ hàng');
          await log('paymentStatus', 'UNPAID', 'EXPIRED', 'EXPIRED: quá hạn giữ hàng');
          order.status = 'CANCELLED';
          order.paymentStatus = 'EXPIRED';
        }
        const held = order.status === 'PENDING_PAYMENT' && order.paymentStatus === 'UNPAID' && !!order.reserveExpiresAt && order.reserveExpiresAt > checkedAt;
        const expired = order.status === 'CANCELLED' && order.paymentStatus === 'EXPIRED';
        const manual = order.status === 'CANCELLED' && order.paymentStatus === 'UNPAID';
        if (!held && !expired && !manual) throw new Error('Trạng thái đơn cần đối soát');
        // Điểm của đơn hết hạn đã hoàn: không tự phục hồi đơn giá cũ, ghi nhận để hoàn tiền thủ công.
        let canFulfill = held || (expired && !order.pointsUsed);
        let voucherId: string | undefined;
        if (expired && order.voucherCode) {
          await tx.$queryRaw`SELECT "id" FROM "Voucher" WHERE "code" = ${order.voucherCode} FOR UPDATE`;
          const voucher = await tx.voucher.findUnique({ where: { code: order.voucherCode } });
          if (!voucher) canFulfill = false;
          else {
            const [used, userUsed] = await Promise.all([tx.voucherUsage.count({ where: { voucherId: voucher.id } }), tx.voucherUsage.count({ where: { voucherId: voucher.id, userId: order.userId } })]);
            if ((voucher.usageLimit != null && used >= voucher.usageLimit) || (voucher.perUserLimit != null && userUsed >= voucher.perUserLimit)) canFulfill = false;
            else voucherId = voucher.id;
          }
        }
        if (canFulfill) {
          for (const [skuId] of lines) await tx.$queryRaw`SELECT "id" FROM "Sku" WHERE "id" = ${skuId} FOR UPDATE`;
          if (expired) {
            const skus = await tx.sku.findMany({ where: { id: { in: lines.map(([skuId]) => skuId) } }, select: { id: true, stock: true, reserved: true } });
            const byId = new Map(skus.map((sku) => [sku.id, sku]));
            canFulfill = lines.every(([skuId, qty]) => { const sku = byId.get(skuId); return !!sku && sku.stock - sku.reserved >= qty; });
          }
        }
        if (canFulfill) {
          for (const [skuId, qty] of lines) {
            const updated = await tx.sku.updateMany({ where: held ? { id: skuId, stock: { gte: qty }, reserved: { gte: qty } } : { id: skuId, stock: { gte: qty } }, data: held ? { stock: { decrement: qty }, reserved: { decrement: qty } } : { stock: { decrement: qty } } });
            if (updated.count !== 1) throw new Error('Không đủ tồn');
          }
          if (voucherId) await tx.voucherUsage.create({ data: { voucherId, userId: order.userId, orderId: id } });
        }
        // Ghi nhận đã nhận tiền độc lập với khả năng giao hàng. Nếu không còn đáp ứng được đơn thì giữ nhánh cần hoàn tiền thủ công.
        const pending = await tx.payment.findFirst({ where: { orderId: id, provider: 'SEPAY', status: { in: ['UNPAID', 'EXPIRED'] }, txnNo: null }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] });
        if (pending) await tx.payment.update({ where: { id: pending.id }, data: { status: 'PAID', txnNo, amount, paidAt: new Date() } });
        else await tx.payment.create({ data: { orderId: id, provider: 'SEPAY', referenceCode: randomUUID(), txnNo, amount, status: 'PAID', paidAt: new Date() } });
        const status = canFulfill ? 'CONFIRMED' : 'CANCELLED';
        const note = canFulfill ? 'SePay thanh toán thành công' : 'Thanh toán muộn: cần hoàn tiền thủ công';
        await tx.order.update({ where: { id }, data: { status, paymentStatus: 'PAID' } });
        await log('paymentStatus', order.paymentStatus, 'PAID', note);
        if (order.status !== status) await log('status', order.status, status, note);
        await event(canFulfill ? 'CONFIRMED' : 'REFUND_REQUIRED');
        return { success: true };
      });
    } catch (error: unknown) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        const event = await this.prisma.paymentWebhookEvent.findUnique({ where: { provider_txnNo: { provider: 'SEPAY', txnNo } }, select: { id: true } });
        if (event) return { success: true };
      }
      throw error;
    }
  }
}
