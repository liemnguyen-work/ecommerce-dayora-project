/**
 * Chi tiết chương trình ưu đãi, điều kiện voucher và liên kết mua sắm.
 */

import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { formatPrice } from '../lib/catalog';
import { promotionDestination, promotionImage, type PromotionDetail } from '../lib/promotions';
import './promotion-page.css';

/**
 * Định dạng mốc thời gian ưu đãi theo ngôn ngữ hiển thị.
 */
const dateText = (value: string) => new Intl.DateTimeFormat('vi-VN', { dateStyle: 'long', timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(value));
/**
 * Tải chương trình theo mã tuyến và trình bày nội dung cùng voucher liên kết.
 */
export default function PromotionPage() {
  const { id = '' } = useParams();
  const [request, setRequest] = useState<{ id: string; data?: PromotionDetail; error?: string; missing?: boolean }>({ id: '' });
  const [attempt, setAttempt] = useState(0);
  const [copiedCode, setCopiedCode] = useState('');
  const copied = !!request.data?.voucher && copiedCode === id + ':' + request.data.voucher.code;
  const [copyError, setCopyError] = useState('');
  const codeRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    api<PromotionDetail>('/promotions/' + encodeURIComponent(id), { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setRequest({ id, data }); })
      .catch((error: unknown) => { if (!controller.signal.aborted) setRequest({ id,
        error: error instanceof Error ? error.message : 'Chưa tải được ưu đãi.',
        missing: typeof error === 'object' && error !== null && 'status' in error && error.status === 404 }); });
    return () => controller.abort();
  }, [id, attempt]);
  const data = request.id === id ? request.data : undefined;
  const error = request.id === id ? request.error : undefined;
  /**
   * Sao chép mã voucher, thông báo kết quả hoặc lỗi thao tác.
   */
  async function copyCode() {
    if (!data?.voucher?.available) return;
    setCopyError('');
    try { await navigator.clipboard.writeText(data.voucher.code); setCopiedCode(id + ':' + data.voucher.code); }
    catch { setCopyError('Chưa sao chép được. Bạn có thể chọn và sao chép mã trong ô bên dưới.'); codeRef.current?.focus(); codeRef.current?.select(); }
  }
  if (!data) return <main className="promotion-page"><nav aria-label="Đường dẫn"><Link to="/">Trang chủ</Link><span> / Ưu đãi</span></nav>
    <section className="promotion-state" aria-live="polite"><p className="promotion-eyebrow">ƯU ĐÃI DAYORA</p>
    <h1>{error ? request.missing ? 'Ưu đãi đã kết thúc hoặc không tồn tại' : 'Chưa tải được ưu đãi' : 'Đang tải ưu đãi…'}</h1>
    {error && <><p>{request.missing ? 'Bạn có thể xem các ưu đãi đang có tại trang chủ.' : error}</p>{!request.missing && <button type="button" onClick={() => { setRequest({ id: '' }); setAttempt(value => value + 1); }}>Thử lại</button>}<Link to="/#promotions">Về ưu đãi đang có</Link></>}
    </section></main>;
  const destination = promotionDestination(data.linkUrl, data.id);
  const image = promotionImage(data.imageUrl);
  const voucher = data.voucher;
  return <main className="promotion-page" key={data.id}>
    <nav className="promotion-breadcrumb" aria-label="Đường dẫn"><Link to="/">Trang chủ</Link><span aria-hidden="true">/</span><Link to="/#promotions">Ưu đãi</Link><span aria-hidden="true">/</span><span>{data.title}</span></nav>
    <div className="promotion-layout">
      <article className="promotion-content">
        <p className="promotion-eyebrow">MỘT CHÚT NIỀM VUI</p><h1>{data.title}</h1>
        {data.subtitle && <p className="promotion-lead">{data.subtitle}</p>}
        {image && <img className="promotion-hero" src={image} alt="" onError={event => { event.currentTarget.hidden = true; }} />}
        <section aria-labelledby="promotion-benefit"><h2 id="promotion-benefit">Ưu đãi dành cho chuyến đi của bạn</h2><p className="promotion-paragraph">{data.description || data.subtitle || 'Khám phá chương trình của DAYORA và xem các điều kiện áp dụng bên dưới.'}</p></section>
        <section aria-labelledby="promotion-terms"><h2 id="promotion-terms">Điều kiện áp dụng</h2>
          {data.terms ? <p className="promotion-paragraph">{data.terms}</p> : <p>Vui lòng xem điều kiện của mã giảm giá và mức giá trên sản phẩm trước khi đặt hàng.</p>}
          <p className="promotion-fineprint">Giá giảm của sản phẩm và mã giảm giá là hai hình thức riêng. Tổng ưu đãi, phí giao và điều kiện theo tài khoản được kiểm tra tại giỏ hàng hoặc thanh toán.</p>
        </section>
        {destination && <Link className="promotion-primary" to={destination}>{destination.startsWith('/san-pham?') ? 'Xem sản phẩm theo chương trình' : destination.startsWith('/san-pham/') ? 'Xem sản phẩm' : 'Khám phá sản phẩm'} <span aria-hidden="true">→</span></Link>}
      </article>
      <aside className="promotion-aside" aria-label="Thời gian và mã ưu đãi">
        <section className="promotion-card"><span className="promotion-chip">Đang diễn ra</span><h2>Thời gian chương trình</h2><dl><div><dt>Bắt đầu</dt><dd>{data.startsAt ? dateText(data.startsAt) : 'Không giới hạn ngày bắt đầu'}</dd></div><div><dt>Kết thúc</dt><dd>{data.endsAt ? dateText(data.endsAt) : 'Chưa ấn định ngày kết thúc'}</dd></div></dl></section>
        {voucher ? <section className="promotion-card promotion-voucher"><p className="promotion-eyebrow">MÃ GIẢM GIÁ</p><h2>{voucher.percentOff !== null ? 'Giảm ' + voucher.percentOff + '%' : voucher.amountOff !== null ? 'Giảm ' + formatPrice(voucher.amountOff) : 'Mã ưu đãi'}</h2>
          <label htmlFor="promotion-code">Mã của chương trình</label><input ref={codeRef} id="promotion-code" readOnly value={voucher.code} onFocus={event => event.currentTarget.select()} />
          <dl>{voucher.minOrderValue !== null && <div><dt>Đơn tối thiểu</dt><dd>{formatPrice(voucher.minOrderValue)}</dd></div>}{voucher.maxDiscount !== null && <div><dt>Giảm tối đa</dt><dd>{formatPrice(voucher.maxDiscount)}</dd></div>}{voucher.perUserLimit !== null && <div><dt>Mỗi tài khoản</dt><dd>{voucher.perUserLimit} lượt</dd></div>}<div><dt>Hạn dùng mã</dt><dd>{dateText(voucher.endsAt)}</dd></div></dl>
          <button className="promotion-primary" type="button" disabled={!voucher.available} onClick={() => void copyCode()}>{voucher.available ? copied ? 'Đã sao chép mã' : 'Sao chép mã' : 'Mã hiện không khả dụng'}</button>
          <p className="promotion-fineprint" role="status">{copied ? 'Đã sao chép. Nhập mã tại giỏ hàng hoặc thanh toán để kiểm tra điều kiện và áp dụng.' : 'Sao chép mã không tự áp dụng giảm giá. Bạn nhập mã khi đặt hàng.'}</p>{copyError && <p role="alert">{copyError}</p>}
        </section> : <section className="promotion-card"><h2>Mua sắm theo nhu cầu</h2><p>Chương trình không cung cấp mã giảm giá. Xem mức giá và ưu đãi hiển thị trên từng sản phẩm trước khi đặt hàng.</p></section>}
        <Link className="promotion-back" to="/#promotions">← Xem các ưu đãi khác</Link>
      </aside>
    </div>
  </main>;
}
