/**
 * Chi tiết đơn, QR thanh toán và theo dõi thay đổi trạng thái từ API.
 */

/* eslint-disable react-refresh/only-export-components -- issue yêu cầu export bảng nhãn trạng thái từ OrderPage */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { formatPrice } from '../lib/catalog';
import '../catalog.css';

type OrderStatus = 'PENDING_PAYMENT' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
type PaymentStatus = 'UNPAID' | 'PAID' | 'FAILED' | 'EXPIRED';
type ShippingStatus = 'NOT_SHIPPED' | 'PREPARING' | 'SHIPPING' | 'DELIVERED' | 'RETURNED';

export interface OrderItem {
  id: string;
  productName: string;
  skuCode: string;
  color: string;
  unitSnapshot?: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  code: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  shippingStatus: ShippingStatus;
  recipientName: string;
  recipientPhone: string;
  address: string;
  subtotal: number;
  discount: number;
  pointsUsed?: number;
  pointsDiscount?: number;
  shippingFee: number;
  total: number;
  voucherCode?: string | null;
  items: OrderItem[];
}

export const statusLabel: Record<Order['status'], string> = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  CONFIRMED: 'Đã xác nhận',
  CANCELLED: 'Đã hủy',
  COMPLETED: 'Hoàn tất',
};

export const paymentLabel: Record<Order['paymentStatus'], string> = {
  UNPAID: 'Chưa thanh toán',
  PAID: 'Đã thanh toán',
  FAILED: 'Thanh toán lỗi',
  EXPIRED: 'Quá hạn thanh toán',
};

const shippingSteps: [Order['shippingStatus'], string][] = [
  ['NOT_SHIPPED', 'Chờ xử lý'],
  ['PREPARING', 'Đang chuẩn bị'],
  ['SHIPPING', 'Đang giao'],
  ['DELIVERED', 'Đã giao'],
];

const orderNotFoundMessage =
  'Không tìm thấy đơn hàng. Đơn có thể không tồn tại hoặc bạn không có quyền xem đơn này.';

/**
 * Lấy mã HTTP từ lỗi để phân biệt hết phiên, không có quyền và lỗi tải dữ liệu.
 */
function getResponseStatus(error: unknown) {
  if (!error || typeof error !== 'object' || !('body' in error)) return undefined;
  const body = error.body;
  if (!body || typeof body !== 'object' || !('statusCode' in body)) return undefined;
  return typeof body.statusCode === 'number' ? body.statusCode : undefined;
}

type PaymentQr = {
  qrUrl: string;
  bank: string;
  accountNumber: string;
  accountName: string;
  amount: number;
  content: string;
  expiresAt: string;
};

/**
 * Quản lý chi tiết đơn, yêu cầu QR, hủy đơn và theo dõi kết quả thanh toán.
 */
function OrderDetails({ id }: { id: string }) {
  const navigate = useNavigate();
  const [qr, setQr] = useState<PaymentQr | null>(null);
  const [remaining, setRemaining] = useState(0);
  const [copyMessage, setCopyMessage] = useState('');
  const [pollError, setPollError] = useState(false);
  const [searchParams] = useSearchParams();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!cancelDialogOpen) return;
    const trigger = cancelButtonRef.current;
    dialogRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    return () => trigger?.focus();
  }, [cancelDialogOpen]);
  const [error, setError] = useState('');
  const [missingOrder, setMissingOrder] = useState(false);

  /**
   * Tải đơn thuộc tài khoản và chỉ cập nhật khi lượt tải còn hợp lệ.
   */
  const load = useCallback(async () => {
    if (!id) {
      setError('Mã đơn hàng không hợp lệ.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setMissingOrder(false);
    try {
      setOrder(await api<Order>(`/orders/${encodeURIComponent(id)}`));
    } catch (requestError) {
      setOrder(null);
      const status = getResponseStatus(requestError);
      if (status === 403 || status === 404) {
        setMissingOrder(true);
        setError(orderNotFoundMessage);
      } else {
        setError(requestError instanceof Error ? requestError.message : 'Chưa tải được đơn hàng.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  /**
   * Yêu cầu máy chủ tạo dữ liệu QR cho đơn còn được phép thanh toán.
   */
  async function pay() {
    setBusy(true);
    setError('');
    try {
      const next = await api<PaymentQr>(`/payments/sepay/${encodeURIComponent(id)}`, { method: 'POST' });
      const expires = Date.parse(next.expiresAt);
      if (!Number.isFinite(expires)) throw new Error('Mã QR không có thời hạn hợp lệ.');
      setRemaining(Math.max(0, Math.ceil((expires - Date.now()) / 1000)));
      setCopyMessage('');
      setPollError(false);
      setQr(next);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Chưa tạo được thanh toán.');
    } finally {
      setBusy(false);
    }
  }

  /**
   * Gửi yêu cầu hủy đơn sau xác nhận rồi làm mới chi tiết.
   */
  async function confirmCancel() {
    setBusy(true);
    setError('');
    try {
      await api(`/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST' });
      setCancelDialogOpen(false);
      setQr(null);
      await load();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Chưa hủy được đơn.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    let active = true;
    api<Order>(`/orders/${encodeURIComponent(id)}`)
      .then((nextOrder) => {
        if (active) setOrder(nextOrder);
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setOrder(null);
        const status = getResponseStatus(requestError);
        if (status === 403 || status === 404) {
          setMissingOrder(true);
          setError(orderNotFoundMessage);
        } else {
          setError(requestError instanceof Error ? requestError.message : 'Chưa tải được đơn hàng.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id]);

  const waiting = order?.paymentStatus === 'UNPAID' && order.status === 'PENDING_PAYMENT';
  useEffect(() => {
    if (!qr || !waiting) return;
    const expires = Date.parse(qr.expiresAt);
    const controller = new AbortController();
    let timer: number | undefined;
    /**
     * Cập nhật thời gian còn lại để giao diện phản ánh hạn giữ hàng.
     */
    const tick = () => {
      const seconds = Math.max(0, Math.ceil((expires - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) {
        window.clearInterval(countdown);
        window.clearTimeout(timer);
      }
    };
    const countdown = window.setInterval(tick, 1000);
    /**
     * Đọc lại trạng thái đơn theo nhịp để nhận kết quả thanh toán hoặc thay đổi nghiệp vụ.
     */
    async function poll() {
      if (Date.now() >= expires || controller.signal.aborted) return;
      try {
        const next = await api<Order>(`/orders/${encodeURIComponent(id)}`, { signal: controller.signal });
        if (controller.signal.aborted) return;
        setPollError(false);
        setOrder(next);
        if (next.paymentStatus === 'PAID') {
          navigate(`/thanh-toan/ket-qua?orderId=${encodeURIComponent(id)}`, { replace: true });
          return;
        }
        if (next.paymentStatus !== 'UNPAID' || next.status !== 'PENDING_PAYMENT') return;
      } catch {
        if (!controller.signal.aborted) setPollError(true);
      }
      if (!controller.signal.aborted && Date.now() < expires) timer = window.setTimeout(poll, 3000);
    }
    timer = window.setTimeout(poll, 3000);
    return () => {
      controller.abort();
      window.clearInterval(countdown);
      window.clearTimeout(timer);
    };
  }, [qr, waiting, id, navigate]);

  /**
   * Sao chép nội dung chuyển khoản và hiển thị phản hồi thao tác.
   */
  async function copyContent(content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setCopyMessage('Đã sao chép nội dung chuyển khoản.');
    } catch {
      setCopyMessage('Chưa thể sao chép. Bạn có thể chọn và chép nội dung bên trên.');
    }
  }

  if (loading) return <main className="order-page"><p className="order-state" role="status">Đang tải thông tin đơn hàng…</p></main>;

  if (!order) {
    return (
      <main className="order-page">
        <section className="order-state order-state-error" role="alert">
          <p className="order-eyebrow">DAYORA · ĐƠN HÀNG</p>
          <h1>{missingOrder ? 'Không tìm thấy đơn hàng' : 'Chưa thể hiển thị đơn hàng'}</h1>
          <p>{error || 'Không tìm thấy đơn hàng.'}</p>
          <div className="order-state-actions">
            {!missingOrder && <button className="cart-button cart-button-primary" type="button" onClick={() => void load()}>Thử lại</button>}
            <Link className="cart-button" to="/tai-khoan">Về tài khoản</Link>
          </div>
        </section>
      </main>
    );
  }

  const stepIndex = shippingSteps.findIndex(([status]) => status === order.shippingStatus);
  const isStopped = order.status === 'CANCELLED' || order.shippingStatus === 'RETURNED';

  return (
    <main className="order-page">
      <header className="order-heading">
        <div>
          <p className="order-eyebrow">DAYORA · THEO DÕI ĐƠN HÀNG</p>
          <h1>Chi tiết đơn hàng</h1>
          <p>Mã đơn <strong>{order.code}</strong></p>
        </div>
        <div className="order-badges" aria-label="Trạng thái đơn hàng">
          <span>{statusLabel[order.status]}</span>
          <span>{paymentLabel[order.paymentStatus]}</span>
        </div>
      </header>

      {searchParams.get('moi') === '1' && <p className="order-new-notice" role="status">Đã tạo đơn thành công. DAYORA đang giữ hàng cho bạn.</p>}

      {error && <p className="order-action-error" role="alert">{error}</p>}

      {order.status === 'PENDING_PAYMENT' && order.paymentStatus === 'UNPAID' && (
        <section className="order-actions" aria-label="Thao tác đơn hàng">
          <div>
            <strong>Hoàn tất đơn hàng của bạn</strong>
            <span>Thanh toán trong thời gian giữ hàng hoặc hủy để trả sản phẩm về kho.</span>
          </div>
          <div className="order-action-buttons">
            <button className="catalog-button order-pay-button" type="button" disabled={busy || (!!qr && remaining === 0)} onClick={() => void pay()}>
              {busy ? 'Đang xử lý…' : qr ? 'Tải lại mã QR' : 'Thanh toán bằng chuyển khoản QR'}
            </button>
            <button ref={cancelButtonRef} className="catalog-button order-cancel-button" type="button" disabled={busy} onClick={() => setCancelDialogOpen(true)}>
              Hủy đơn
            </button>
          </div>
        </section>
      )}

      {(order.paymentStatus === 'EXPIRED' || (qr && waiting && remaining === 0)) && <p className="order-action-error" role="status">Đơn đã hết hạn.</p>}
      {qr && waiting && remaining > 0 && (
        <section className="order-card sepay-qr" aria-labelledby="sepay-title">
          <div className="sepay-qr-code">
            <img src={qr.qrUrl} alt="Mã QR chuyển khoản cho đơn hàng" width="240" height="240" referrerPolicy="no-referrer" />
            <p className="sepay-qr-timer">Thời gian còn lại <strong>{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</strong></p>
          </div>
          <div className="sepay-qr-details">
            <p className="order-eyebrow">SEPAY · CHUYỂN KHOẢN QR</p>
            <h2 id="sepay-title">Quét mã để thanh toán</h2>
            <p>Chuyển đúng số tiền và nội dung để DAYORA xác nhận đơn.</p>
            <dl>
              <dt>Ngân hàng</dt><dd>{qr.bank}</dd>
              <dt>Số tài khoản</dt><dd>{qr.accountNumber}</dd>
              <dt>Chủ tài khoản</dt><dd>{qr.accountName}</dd>
            </dl>
            <dl className="sepay-transfer">
              <div><dt>Số tiền</dt><dd className="sepay-amount">{formatPrice(qr.amount)}</dd></div>
              <div><dt>Nội dung chuyển khoản</dt><dd><strong>{qr.content}</strong></dd></div>
            </dl>
            <button className="sepay-copy" type="button" onClick={() => void copyContent(qr.content)}>Sao chép nội dung</button>
            <p role="status">{copyMessage}</p>
            {pollError && <p role="status">Kết nối gián đoạn. Đang thử kiểm tra lại.</p>}
          </div>
        </section>
      )}

      {cancelDialogOpen && (
        <div className="order-dialog-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !busy) setCancelDialogOpen(false);
        }}>
          <section ref={dialogRef} className="order-dialog" role="dialog" aria-modal="true" aria-labelledby="cancel-dialog-title" aria-describedby="cancel-dialog-description" onKeyDown={(event) => {
            if (event.key === 'Escape' && !busy) { event.preventDefault(); setCancelDialogOpen(false); }
            if (event.key !== 'Tab') return;
            const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
            if (!buttons.length) { event.preventDefault(); return; }
            const first = buttons[0];
            const last = buttons[buttons.length - 1];
            if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
          }}>
            <span className="order-dialog-icon" aria-hidden="true">!</span>
            <p className="order-eyebrow">XÁC NHẬN HỦY ĐƠN</p>
            <h2 id="cancel-dialog-title">Bạn muốn hủy đơn này?</h2>
            <p id="cancel-dialog-description">Các sản phẩm đang giữ sẽ được trả lại kho. Thao tác này không thể hoàn tác.</p>
            <div className="order-dialog-actions">
              <button className="catalog-button order-dialog-back" type="button" disabled={busy} onClick={() => setCancelDialogOpen(false)}>Giữ lại đơn</button>
              <button className="catalog-button order-dialog-confirm" type="button" disabled={busy} onClick={() => void confirmCancel()}>
                {busy ? 'Đang hủy…' : 'Xác nhận hủy'}
              </button>
            </div>
          </section>
        </div>
      )}

      <section className="order-card order-progress" aria-labelledby="shipping-title">
        <div className="order-section-heading"><p className="order-eyebrow">HÀNH TRÌNH ĐƠN HÀNG</p><h2 id="shipping-title">Tiến trình giao hàng</h2></div>
        {isStopped && <p className="order-progress-note">{order.status === 'CANCELLED' ? 'Đơn hàng đã được hủy.' : 'Đơn hàng đã được hoàn trả.'}</p>}
        <ol className="order-timeline">
          {shippingSteps.map(([status, label], index) => {
            const reached = !isStopped && index <= stepIndex;
            const current = !isStopped && index === stepIndex;
            return <li className={reached ? 'is-reached' : ''} aria-current={current ? 'step' : undefined} key={status}><span aria-hidden="true">{reached ? '✓' : index + 1}</span><strong>{label}</strong></li>;
          })}
        </ol>
      </section>

      <div className="order-layout">
        <section className="order-card order-items" aria-labelledby="items-title">
          <div className="order-section-heading"><p className="order-eyebrow">SẢN PHẨM</p><h2 id="items-title">Các món trong đơn</h2></div>
          <div className="order-item-list">
            {order.items.map((item) => (
              <article className="order-item" key={item.id}>
                <div className="order-item-image"><span aria-hidden="true">DAYORA</span><img src={`/products/${encodeURIComponent(item.skuCode)}.jpg`} alt={item.productName} onError={(event) => { event.currentTarget.hidden = true; }} /></div>
                <div><h3>{item.productName}</h3><p>{[item.color, item.unitSnapshot, item.skuCode].filter(Boolean).join(' · ')}</p><small>{formatPrice(item.unitPrice)} × {item.quantity}</small></div>
                <strong>{formatPrice(item.lineTotal)}</strong>
              </article>
            ))}
          </div>
        </section>

        <aside className="order-sidebar">
          <section className="order-card order-recipient" aria-labelledby="recipient-title">
            <div className="order-section-heading"><p className="order-eyebrow">NGƯỜI NHẬN</p><h2 id="recipient-title">Thông tin giao hàng</h2></div>
            <dl><div><dt>Họ và tên</dt><dd>{order.recipientName}</dd></div><div><dt>Số điện thoại</dt><dd>{order.recipientPhone}</dd></div><div><dt>Địa chỉ</dt><dd>{order.address}</dd></div></dl>
          </section>

          <section className="order-card order-summary" aria-labelledby="summary-title">
            <div className="order-section-heading"><p className="order-eyebrow">THANH TOÁN</p><h2 id="summary-title">Tổng đơn hàng</h2></div>
            <dl>
              <div><dt>Tạm tính</dt><dd>{formatPrice(order.subtotal)}</dd></div>
              <div><dt>Giảm giá</dt><dd>−{formatPrice(order.discount)}</dd></div>
              {(order.pointsDiscount ?? 0) > 0 && <div><dt>Đổi điểm ({order.pointsUsed} điểm)</dt><dd>−{formatPrice(order.pointsDiscount ?? 0)}</dd></div>}
              <div><dt>Phí vận chuyển</dt><dd>+{formatPrice(order.shippingFee)}</dd></div>
              {order.voucherCode && <div><dt>Voucher</dt><dd>{order.voucherCode}</dd></div>}
              <div className="order-total"><dt>Tổng cộng</dt><dd>{formatPrice(order.total)}</dd></div>
            </dl>
          </section>
        </aside>
      </div>
    </main>
  );
}

/**
 * Lấy mã đơn từ tuyến và hiển thị vùng chi tiết tương ứng.
 */
export default function OrderPage() {
  const { id = '' } = useParams();
  const { user, loading } = useAuth();
  if (loading) return <main className="order-page"><p className="order-state" role="status">Đang kiểm tra đăng nhập…</p></main>;
  if (!user) return <Navigate to={`/dang-nhap?next=${encodeURIComponent(`/don-hang/${id}`)}`} replace />;
  return <OrderDetails key={id} id={id} />;
}
