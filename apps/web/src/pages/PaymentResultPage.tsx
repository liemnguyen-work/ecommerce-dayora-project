/**
 * Trang hiển thị kết quả thanh toán dựa trên trạng thái đơn từ máy chủ.
 */

import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../lib/api';
import '../catalog.css';

import type { Order } from './OrderPage';

const paymentResultError =
  'Không đọc được kết quả thanh toán. Vui lòng kiểm tra lại trạng thái trong Đơn hàng của tôi.';

/**
 * Lấy mã đơn và khởi tạo vùng kiểm tra kết quả thanh toán.
 */
export default function PaymentResultPage() {
  const { search } = useLocation();
  const id = new URLSearchParams(search).get('orderId');
  return <PaymentResult key={id} id={id} />;
}

/**
 * Đọc trạng thái đơn để trình bày thành công, đang chờ hoặc lỗi có thể thử lại.
 */
function PaymentResult({ id }: { id: string | null }) {
  const [result, setResult] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    if (!id) return;
    const controller = new AbortController();

    api<Order>(`/orders/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then((data) => {
        if (active) setResult(data);
      })
      .catch(() => {
        if (!active) return;
        setError(paymentResultError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [attempt, id]);

  /**
   * Yêu cầu kiểm tra lại trạng thái đơn khi người dùng chọn thử lại.
   */
  function retryCheck() {
    setResult(null);
    setError('');
    setLoading(true);
    setAttempt((value) => value + 1);
  }

  if (loading && id) {
    return (
      <main className="payment-result-page">
        <section className="payment-result-card payment-result-loading" role="status">
          <span className="payment-result-spinner" aria-hidden="true" />
          <p className="payment-result-eyebrow">DAYORA · ĐANG ĐỐI CHIẾU</p>
          <h1>Đang kiểm tra thanh toán</h1>
          <p>Vui lòng giữ nguyên trang trong giây lát.</p>
        </section>
      </main>
    );
  }

  if (error || !id) {
    return (
      <main className="payment-result-page">
        <section className="payment-result-card is-invalid" role="alert">
          <span className="payment-result-icon" aria-hidden="true">!</span>
          <p className="payment-result-eyebrow">DAYORA · CHƯA THỂ KIỂM TRA</p>
          <h1>Không thể tải kết quả</h1>
          <p className="payment-result-message">{error || paymentResultError}</p>
          <div className="payment-result-actions">
            {id && <button type="button" className="payment-result-primary" onClick={retryCheck}>Thử lại</button>}
            <Link className="payment-result-secondary" to="/tai-khoan">Đơn hàng của tôi</Link>
          </div>
        </section>
      </main>
    );
  }

  const success = result?.paymentStatus === 'PAID';
  const expired = result?.paymentStatus === 'EXPIRED';
  const cancelled = result?.status === 'CANCELLED';
  const title = success ? 'Thanh toán thành công' : expired ? 'Đơn đã hết hạn' : cancelled ? 'Đơn hàng đã hủy' : 'Chưa thanh toán';
  const statusClass = success ? 'is-success' : 'is-failed';

  return (
    <main className="payment-result-page">
      <section className={`payment-result-card ${statusClass}`} aria-live="polite">
        <span className="payment-result-icon" aria-hidden="true">{success ? '✓' : '!'}</span>
        <p className="payment-result-eyebrow">DAYORA · KẾT QUẢ THANH TOÁN</p>
        <h1>{title}</h1>
        <p className="payment-result-message">{success ? 'DAYORA đã xác nhận giao dịch.' : 'Bạn có thể kiểm tra trạng thái tại trang chi tiết đơn.'}</p>

        {result?.code && (
          <div className="payment-result-order">
            <span>Mã đơn hàng</span>
            <strong>{result.code}</strong>
          </div>
        )}


        <div className="payment-result-actions">
          {result?.id && (
            <Link className="payment-result-primary" to={`/don-hang/${encodeURIComponent(result.id)}`}>
              Xem đơn hàng
            </Link>
          )}
          <Link className="payment-result-secondary" to="/">Về trang chủ</Link>
        </div>
      </section>
    </main>
  );
}
