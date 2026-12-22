import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { formatPrice } from '../lib/catalog';
import './CustomerActivity.css';

type AiPurchase = { orderId: string; code: string; status: string; paymentStatus: string; createdAt: string; paidAt: string | null };
type AiRow = { cartAddedAt?: string | null; purchases?: AiPurchase[]; id: string; question: string; response: unknown; status: string; createdAt: string; guestSessionId?: string; user?: { fullName: string; email: string } | null };
type Ledger = { id: string; orderId: string; kind: string; points: number; createdAt: string; order: { code: string } };
export type LoyaltyData = { balance: number; pointValue: number; earnSpend: number; entries: Ledger[] };

/** Chuyển kết quả AI có cấu trúc thành nội dung đọc được, luôn hiển thị bằng văn bản an toàn. */
function answerText(value: unknown): string {
  if (value == null) return 'Chưa có kết quả.';
  if (typeof value !== 'object') return String(value);
  const labels: Record<string, string> = { scenario: 'Chuyến đi', people: 'Số người', budget: 'Ngân sách', owned: 'Đồ đã có', note: 'Giải thích', needs: 'Nhu cầu', changes: 'Điều chỉnh', quantity: 'Số lượng', capacity: 'Sức chứa', useType: 'Công dụng', skuId: 'Mã sản phẩm', ruleId: 'Quy tắc' };
  if (Array.isArray(value)) return value.map(answerText).join(' • ');
  return Object.entries(value).map(([key, val]) => (labels[key] ?? key) + ': ' + answerText(val)).join('\n');
}

/** Phân trang lịch sử AI cho chủ tài khoản hoặc quản trị viên, có trạng thái tải/lỗi/thử lại. */
export function AiHistoryPanel({ admin = false }: { admin?: boolean }) {
  const [page, setPage] = useState(1), [rows, setRows] = useState<AiRow[]>([]);
  const [loading, setLoading] = useState(true), [error, setError] = useState(''), [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    api<AiRow[]>((admin ? '/admin/ai-history' : '/me/ai-history') + '?page=' + page).then(data => { if (active) { setRows(data); setError(''); } }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : 'Chưa tải được lịch sử AI.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [admin, page, retry]);
  /** Đặt lại trạng thái tải và yêu cầu lấy lại đúng trang đang xem sau khi gặp lỗi hoặc cập nhật đơn. */
  const reload = () => { setLoading(true); setError(''); setRetry(n => n + 1); };
  return <div className="customer-activity mt-5 space-y-4" aria-busy={loading}>
    <h2 className="text-xl font-bold">Lịch sử hỏi AI</h2>
    <p>Câu hỏi, kết quả và các bước mua hàng liên quan được lưu để đối chiếu quá trình tư vấn.</p>
    {loading && <p role="status">Đang tải lịch sử…</p>}
    {error && <p role="alert">{error}</p>}
    {!loading && !error && rows.length === 0 && <p>Chưa có lượt hỏi AI.</p>}
    {!loading && !error && rows.map(row => <article key={row.id} className="rounded-2xl border border-ink/20 bg-paper p-4 space-y-2">
      <p><time>{new Date(row.createdAt).toLocaleString('vi-VN')}</time> - {row.status === 'SUCCESS' ? 'Thành công' : row.status === 'FAILED' ? 'Chưa xử lý được' : 'Đang xử lý'}</p>
      {admin && <p className="break-words">{row.user ? row.user.fullName + ' (' + row.user.email + ')' : 'Khách vãng lai - ' + (row.guestSessionId ?? '').slice(0, 8)}</p>}
      <p className="whitespace-pre-wrap break-words"><strong>Khách hỏi:</strong> {row.question}</p>
      <details><summary className="cursor-pointer font-semibold">Kết quả AI</summary><p className="mt-2 whitespace-pre-wrap break-words">{answerText(row.response)}</p></details>
      <section className="rounded-xl bg-ink/5 p-3 space-y-2" aria-label="Từ tư vấn đến mua hàng">
        <h3 className="font-semibold">Từ tư vấn đến mua hàng</h3>
        <p>{row.cartAddedAt ? 'Đã thêm vào giỏ: ' + new Date(row.cartAddedAt).toLocaleString('vi-VN') : 'Chưa ghi nhận thêm vào giỏ.'}</p>
        {!row.purchases?.length && <p>Chưa ghi nhận đơn hàng từ lượt tư vấn này.</p>}
        {row.purchases?.map(order => <div key={order.orderId} className="border-t border-ink/15 pt-2">
          <Link className="underline break-all" to={admin ? '/admin?muc=don-hang' : '/don-hang/' + order.orderId}>Đơn {order.code}</Link>
          <p>Tạo đơn: {new Date(order.createdAt).toLocaleString('vi-VN')}</p>
          <p>{order.paymentStatus === 'PAID' ? 'Đã thanh toán' + (order.paidAt ? ': ' + new Date(order.paidAt).toLocaleString('vi-VN') : '') : order.paymentStatus === 'EXPIRED' ? 'Đã hết hạn thanh toán' : 'Chưa thanh toán'}{order.status === 'CANCELLED' ? ' - Đơn đã hủy' : ''}</p>
        </div>)}
      </section>
    </article>)}
    <div className="flex flex-wrap gap-3"><button className="cart-button" disabled={loading || page === 1} onClick={() => { setLoading(true); setPage(n => n - 1); }}>Trang trước</button><span>Trang {page}</span><button className="cart-button" disabled={loading || rows.length < 20} onClick={() => { setLoading(true); setPage(n => n + 1); }}>Trang sau</button><button className="cart-button" disabled={loading} onClick={reload}>{error ? 'Thử lại' : 'Tải lại'}</button></div>
  </div>;
}

/** Hiển thị số dư thật và sổ tích, đổi, hoàn điểm của chính tài khoản hiện tại. */
export function LoyaltyPanel() {
  const [page, setPage] = useState(1), [data, setData] = useState<LoyaltyData | null>(null), [error, setError] = useState(''), [loading, setLoading] = useState(true), [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    api<LoyaltyData>('/me/loyalty?page=' + page).then(value => { if (active) { setData(value); setError(''); } }).catch((e: unknown) => { if (active) setError(e instanceof Error ? e.message : 'Chưa tải được điểm.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, retry]);
  const labels: Record<string, string> = { EARN: 'Tích điểm', REDEEM: 'Đổi điểm', REFUND: 'Hoàn điểm' };
  return <div className="customer-activity space-y-4" aria-busy={loading}>
    <h2 className="text-xl font-bold">Khách hàng thân thiết</h2>
    <p>Mỗi 100.000đ tiền hàng thực trả được 1 điểm, làm tròn xuống theo từng đơn. Cộng một lần khi đơn đã thanh toán và đã giao. Không tính phí giao hàng.</p>
    <p>Đổi 1 điểm giảm 1.000đ tại checkout. Điểm được trừ khi tạo đơn và hoàn lại nếu đơn hủy hoặc hết hạn. Áp dụng cho đơn tạo từ khi tính năng được triển khai.</p>
    {loading && <p role="status">Đang tải điểm…</p>}{error && <p role="alert">{error}</p>}
    {!loading && !error && data && <><div className="rounded-2xl bg-ink p-5 text-paper"><p className="text-2xl font-bold">{data.balance} điểm</p><p>Tương đương {formatPrice(data.balance * data.pointValue)}</p></div>
      <h3 className="font-bold">Lịch sử điểm</h3>{data.entries.length === 0 && <p>Chưa có giao dịch điểm.</p>}
      {data.entries.map(entry => <div className="rounded-xl border border-ink/20 p-3" key={entry.id}><p><strong>{labels[entry.kind] ?? entry.kind}: {entry.points > 0 ? '+' : ''}{entry.points} điểm</strong></p><Link className="underline break-all" to={'/don-hang/' + entry.orderId}>Đơn {entry.order.code}</Link><p>{new Date(entry.createdAt).toLocaleString('vi-VN')}</p></div>)}</>}
    <div className="flex flex-wrap gap-3"><button className="cart-button" disabled={loading || page === 1} onClick={() => { setLoading(true); setPage(n => n - 1); }}>Trang trước</button><span>Trang {page}</span><button className="cart-button" disabled={loading || (data?.entries.length ?? 0) < 20} onClick={() => { setLoading(true); setPage(n => n + 1); }}>Trang sau</button><button className="cart-button" disabled={loading} onClick={() => { setLoading(true); setRetry(n => n + 1); }}>Tải lại</button></div>
  </div>;
}
