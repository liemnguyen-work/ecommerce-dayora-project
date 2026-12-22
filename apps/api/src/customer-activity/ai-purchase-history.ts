import type { Prisma } from '../generated/prisma/client.js';

/** Cookie phiên Guest chỉ được máy chủ đọc, không lấy mã phiên từ body/query. */
export function aiGuestSession(cookie = ''): string | undefined {
  const value = cookie.split(';').map(part => part.trim()).find(part => part.startsWith('dayora_ai_session='))?.slice(18);
  return value && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value) ? value : undefined;
}

/** Chỉ chọn mã và trạng thái đơn, không kéo địa chỉ/điện thoại vào lịch sử AI. */
export function aiPurchaseInclude(userId?: string) {
  return {
    orderItems: {
      ...(userId ? { where: { order: { userId } } } : {}),
      distinct: ['orderId'],
      orderBy: { order: { createdAt: 'desc' } },
      select: { order: { select: {
        id: true, code: true, status: true, paymentStatus: true, createdAt: true,
        statusLogs: { where: { field: 'paymentStatus', toValue: 'PAID' }, orderBy: { createdAt: 'asc' }, take: 1, select: { createdAt: true } },
      } } },
    },
  } satisfies Prisma.AiInteractionInclude;
}
type PurchaseRows = { orderItems: { order: { id: string; code: string; status: string; paymentStatus: string; createdAt: Date; statusLogs: { createdAt: Date }[] } }[] };

/** Trạng thái thanh toán lấy từ đơn thật, luôn phản ánh cả hủy/hết hạn/tiền đến muộn. */
export function withAiPurchases<T extends PurchaseRows>(row: T) {
  const { orderItems, ...history } = row;
  const unique = new Map(orderItems.map(({ order }) => [order.id, order]));
  return { ...history, purchases: [...unique.values()].map(({ id, statusLogs, ...order }) => ({ orderId: id, ...order, paidAt: statusLogs[0]?.createdAt ?? null })) };
}
