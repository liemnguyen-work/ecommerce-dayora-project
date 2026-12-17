import { api } from '../lib/api';
import type { LoyaltyData } from '../components/CustomerActivity';
/**
 * Biểu mẫu giao hàng và xác nhận đơn trên cơ sở báo giá đã kiểm tra ở máy chủ.
 */

import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth, type User } from '../lib/auth';
import { expectedOf, getCart, previewOrder, savedVoucher, saveVoucher, type Cart, type Preview } from '../lib/cart';
import { formatPrice } from '../lib/catalog';
import { API_BASE } from '../lib/api';
import '../catalog.css';
import vietnamWards from '../data/vietnam-wards.json';

const provinces = [
  "An Giang",
  "Bắc Ninh",
  "Cà Mau",
  "Cao Bằng",
  "Cần Thơ",
  "Đà Nẵng",
  "Đắk Lắk",
  "Điện Biên",
  "Đồng Nai",
  "Đồng Tháp",
  "Gia Lai",
  "Hà Nội",
  "Hà Tĩnh",
  "Hải Phòng",
  "Hồ Chí Minh",
  "Huế",
  "Hưng Yên",
  "Khánh Hòa",
  "Lai Châu",
  "Lâm Đồng",
  "Lạng Sơn",
  "Lào Cai",
  "Nghệ An",
  "Ninh Bình",
  "Phú Thọ",
  "Quảng Ngãi",
  "Quảng Ninh",
  "Quảng Trị",
  "Sơn La",
  "Tây Ninh",
  "Thái Nguyên",
  "Thanh Hóa",
  "Tuyên Quang",
  "Vĩnh Long"
];

type RecipientErrors = Partial<Record<'name' | 'phone' | 'address' | 'province' | 'district', string>>;
type ErrorBody = { code?: string; message?: string | string[]; preview?: Preview; oldVersion?: number; newVersion?: number };
type Confirmation = { before: Preview; after: Preview };

class RulesetChangedError extends Error {
  oldVersion?: number;
  newVersion?: number;

  /**
   * Khởi tạo lỗi nghiệp vụ có dữ liệu kèm theo để giao diện xử lý thay đổi của đơn.
   */
  constructor(oldVersion?: number, newVersion?: number) {
    super('Quy tắc chọn đồ vừa cập nhật.');
    this.name = 'RulesetChangedError';
    this.oldVersion = oldVersion;
    this.newVersion = newVersion;
  }
}

class ConfirmError extends Error {
  preview: Preview;

  /**
   * Khởi tạo lỗi nghiệp vụ có dữ liệu kèm theo để giao diện xử lý thay đổi của đơn.
   */
  constructor(preview: Preview) {
    super('Thông tin đơn hàng vừa thay đổi. Vui lòng kiểm tra lại.');
    this.name = 'ConfirmError';
    this.preview = preview;
  }
}


/**
 * Quản lý địa chỉ, voucher, báo giá và các bước xác nhận lại dữ liệu trước khi tạo đơn.
 */
function CheckoutForm({ user }: { user: User }) {
  const navigate = useNavigate();
  const [name, setName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone ?? '');
  const [address, setAddress] = useState('');
  const [province, setProvince] = useState('');
  const [district, setDistrict] = useState('');
  const [errors, setErrors] = useState<RecipientErrors>({});
  const [ready, setReady] = useState(false);
  const [cart, setCart] = useState<Cart | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loadingCart, setLoadingCart] = useState(true);
  const [retryCount, setRetryCount] = useState(0);
  const [previewRetryCount, setPreviewRetryCount] = useState(0);
  const [previewing, setPreviewing] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [rulesetChange, setRulesetChange] = useState<RulesetChangedError | null>(null);
  const [sending, setSending] = useState(false);
  const [confirm, setConfirm] = useState<Confirmation | null>(null);
  const [voucher, setVoucher] = useState(savedVoucher);
  const [voucherError, setVoucherError] = useState('');
  const [pointsToUse, setPointsToUse] = useState(0);
  const [pointBalance, setPointBalance] = useState<number | null>(null);
  const [pointError, setPointError] = useState('');
  useEffect(() => {
    let active = true;
    api<LoyaltyData>('/me/loyalty').then(value => { if (active) setPointBalance(value.balance); }).catch(() => { if (active) setPointError('Chưa tải được số dư điểm. Bạn vẫn có thể đặt hàng không dùng điểm.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    getCart()
      .then((nextCart) => {
        if (active) setCart(nextCart);
      })
      .catch((error: unknown) => {
        if (active) setRequestError(error instanceof Error ? error.message : 'Chưa tải được giỏ hàng.');
      })
      .finally(() => {
        if (active) setLoadingCart(false);
      });
    return () => { active = false; };
  }, [retryCount]);

  useEffect(() => {
    if (!cart?.items.length || !province.trim()) {
      return;
    }

    let active = true;
    const zone = {
      province: province.trim(),
      district: district.trim() || '-',
    };

    Promise.resolve()
      .then(() => {
        if (!active) return null;
        setPreviewing(true);
        setRequestError('');
        return previewOrder(cart, voucher, zone, pointsToUse);
      })
      .then((nextPreview) => {
        if (active && nextPreview) {
          setPreview(nextPreview);
          setVoucherError(voucher && !nextPreview.voucher?.valid ? (nextPreview.voucher?.reason ?? 'Mã không còn sử dụng được.') : '');
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        setPreview(null);
        if (voucher) setVoucherError(error instanceof Error ? error.message : 'Chưa kiểm tra được mã.');
        setRequestError(error instanceof Error ? error.message : 'Chưa tính được tổng tiền.');
      })
      .finally(() => {
        if (active) setPreviewing(false);
      });
    return () => { active = false; };
  }, [cart, district, province, voucher, previewRetryCount, pointsToUse]);

  /**
   * Kiểm tra các trường giao hàng bắt buộc và định dạng trước khi gửi yêu cầu.
   */
  function validate() {
    const next: RecipientErrors = {};
    if (!name.trim()) next.name = 'Vui lòng nhập họ tên người nhận.';
    if (!/^(0|\+84)\d{9}$/.test(phone.replace(/\s/g, ''))) next.phone = 'Số điện thoại phải có 10 chữ số và bắt đầu bằng 0.';
    if (!address.trim()) next.address = 'Vui lòng nhập địa chỉ giao hàng.';
    if (!province.trim()) next.province = 'Vui lòng nhập tỉnh hoặc thành phố.';
    if (!district.trim()) next.district = 'Vui l\u00f2ng ch\u1ecdn ph\u01b0\u1eddng, x\u00e3 ho\u1eb7c \u0111\u1eb7c khu.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  /**
   * Gửi yêu cầu tạo đơn kèm dữ liệu kỳ vọng để máy chủ đối chiếu giá, tồn và quy tắc.
   */
  async function placeOrder(total: number, orderCart = cart, voucherCode = voucher) {
    if (!orderCart) throw new Error('Giỏ hàng chưa sẵn sàng.');
    const response = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        recipient: {
          name: name.trim(),
          phone: phone.replace(/\s/g, ''),
          address: address.trim(),
          province: province.trim(),
          district: district.trim() || '-',
        },
        voucherCode: voucherCode || undefined,
        expected: expectedOf(orderCart),
        expectedTotal: total,
        pointsToUse,
      }),
    });
    const body = await response.json().catch(() => ({})) as ErrorBody & { id?: string };
    if (response.status === 409 && body.code === 'RULESET_CHANGED') {
      throw new RulesetChangedError(body.oldVersion, body.newVersion);
    }
    if (response.status === 409 && body.code === 'CONFIRM_REQUIRED' && body.preview) {
      throw new ConfirmError(body.preview);
    }
    if (!response.ok) {
      if (body.code === 'OUT_OF_STOCK') {
        throw new Error('Một số món vừa hết hàng. Hãy quay lại giỏ để điều chỉnh.');
      }
      const message = Array.isArray(body.message) ? body.message.join('. ') : body.message;
      throw new Error(message ?? `Không thể tạo đơn (lỗi ${response.status}).`);
    }
    if (!body.id) throw new Error('Chưa nhận được mã đơn hàng. Vui lòng thử lại.');
    return { id: body.id };
  }

  /**
   * Kiểm tra biểu mẫu, làm mới báo giá cần thiết và bắt đầu xác nhận đặt hàng.
   */
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validate()) {
      setReady(false);
      return;
    }
    if (!preview || previewing) {
      setRequestError('Đang tính tổng tiền, bạn chờ một chút.');
      return;
    }
    setReady(true);
    setSending(true);
    setRequestError('');
    setRulesetChange(null);
    try {
      const acceptedVoucher = preview.voucher?.valid && (preview.voucher.discount ?? 0) > 0 ? voucher : '';
      const order = await placeOrder(preview.total, cart, acceptedVoucher);
      saveVoucher('');
      navigate(`/don-hang/${encodeURIComponent(order.id)}?moi=1`);
    } catch (error) {
      if (error instanceof RulesetChangedError) {
        setRulesetChange(error);
      } else if (error instanceof ConfirmError) {
        setConfirm({ before: preview, after: error.preview });
        setRequestError('');
      } else {
        setRequestError(error instanceof Error ? error.message : 'Không thể tạo đơn hàng.');
      }
    } finally {
      setSending(false);
    }
  }

  /**
   * Chấp nhận báo giá mới sau khi người dùng đã xem các thay đổi của giỏ.
   */
  async function acceptChanges() {
    if (!confirm) return;
    setSending(true);
    setRequestError('');
    setRulesetChange(null);
    try {
      const latestCart = await getCart();
      const acceptedVoucher = confirm.after.voucher?.valid && (confirm.after.voucher.discount ?? 0) > 0 ? voucher : '';
      setCart(latestCart);
      setPreview(confirm.after);
      const order = await placeOrder(confirm.after.total, latestCart, acceptedVoucher);
      saveVoucher('');
      setConfirm(null);
      navigate(`/don-hang/${encodeURIComponent(order.id)}?moi=1`);
    } catch (error) {
      if (error instanceof RulesetChangedError) {
        setConfirm(null);
        setRulesetChange(error);
      } else if (error instanceof ConfirmError) {
        setConfirm({ before: confirm.after, after: error.preview });
      } else {
        setConfirm(null);
        setRequestError(error instanceof Error ? error.message : 'Không thể tạo đơn hàng.');
      }
    } finally {
      setSending(false);
    }
  }

  /**
   * Cung cấp thuộc tính và xử lý cập nhật thống nhất cho các ô thông tin giao hàng.
   */
  const inputProps = (field: keyof RecipientErrors) => ({
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `checkout-${field}-error` : undefined,
  });

  if (!loadingCart && !cart && requestError) {
    return <main className="checkout-page"><h1>Chưa tải được giỏ hàng</h1><p role="alert">{requestError}</p><button className="cart-button cart-button-primary" type="button" onClick={() => { setLoadingCart(true); setRequestError(''); setRetryCount((count) => count + 1); }}>Thử lại</button></main>;
  }

  return (
    <main className="checkout-page">
      <header className="checkout-heading">
        <p>DAYORA · THANH TOÁN</p>
        <h1>Thông tin người nhận</h1>
        <span>Điền thông tin giao hàng để DAYORA tính phí và tổng tiền chính xác ở bước tiếp theo.</span>
      </header>

      <div className="checkout-layout">
        <form className="checkout-form-card" onSubmit={submit} noValidate>
          <div className="checkout-section-title">
            <span>1</span>
            <div><h2>Người nhận hàng</h2><p>Thông tin dùng để liên hệ khi giao hàng.</p></div>
          </div>

          <div className="checkout-fields">
            <label className="checkout-field" htmlFor="checkout-name">
              <span>Họ và tên *</span>
              <input id="checkout-name" name="name" required {...inputProps('name')} autoComplete="name" value={name} onChange={(event) => { setName(event.target.value); setReady(false); }} />
              {errors.name && <small id="checkout-name-error" role="alert">{errors.name}</small>}
            </label>
            <label className="checkout-field" htmlFor="checkout-phone">
              <span>Số điện thoại *</span>
              <input id="checkout-phone" name="phone" type="tel" required {...inputProps('phone')} autoComplete="tel" inputMode="tel" value={phone} onChange={(event) => { setPhone(event.target.value); setReady(false); }} placeholder="0901234567" />
              {errors.phone && <small id="checkout-phone-error" role="alert">{errors.phone}</small>}
            </label>
            <label className="checkout-field checkout-field-wide" htmlFor="checkout-address">
              <span>Địa chỉ *</span>
              <input id="checkout-address" name="address" required {...inputProps('address')} autoComplete="street-address" value={address} onChange={(event) => { setAddress(event.target.value); setReady(false); }} placeholder="Số nhà, tên đường, phường/xã" />
              {errors.address && <small id="checkout-address-error" role="alert">{errors.address}</small>}
            </label>
            <label className="checkout-field" htmlFor="checkout-province">
              <span>Tỉnh / Thành phố *</span>
              <select id="checkout-province" name="province" required {...inputProps('province')} autoComplete="address-level1" value={province} onChange={(event) => { setProvince(event.target.value); setDistrict(''); setReady(false); }}><option value="">Chọn tỉnh / thành phố</option>{provinces.map((item) => <option key={item} value={item}>{item}</option>)}</select>
              {errors.province && <small id="checkout-province-error" role="alert">{errors.province}</small>}
            </label>
            <label className="checkout-field" htmlFor="checkout-district">
              <span>Xã / Phường / Đặc khu</span>
              <select id="checkout-district" name="district" required aria-invalid={Boolean(errors.district)} aria-describedby={errors.district ? "checkout-district-error" : undefined} autoComplete="address-level2" value={district} disabled={!province} onChange={(event) => { setDistrict(event.target.value); setReady(false); }}><option value="">{province ? "Chọn xã / phường / đặc khu" : "Chọn tỉnh / thành phố trước"}</option>{(vietnamWards.wards[province as keyof typeof vietnamWards.wards] ?? []).map((ward) => <option key={ward} value={ward}>{ward}</option>)}</select>
              {errors.district && <small id="checkout-district-error" role="alert">{errors.district}</small>}
            </label>
          </div>

          {ready && <p className="checkout-ready" role="status">Thông tin người nhận hợp lệ. Bạn đã sẵn sàng sang bước tính phí giao hàng.</p>}

          <div className="checkout-actions">
            <Link className="cart-button" to="/gio-hang">← Quay lại giỏ hàng</Link>
            <button className="cart-button cart-button-primary" type="submit" disabled={sending || previewing || !preview}>
              {sending ? 'Đang xử lý…' : 'Đặt hàng'}
            </button>
          </div>
        </form>

        <aside className="checkout-sidebar">
          <section className="checkout-summary" aria-label="Tóm tắt thanh toán" aria-busy={previewing}>
            <p className="checkout-summary-eyebrow">ĐƠN HÀNG CỦA BẠN</p>
            <h2>Tóm tắt chi phí</h2>
            {cart && cart.items.length > 0 && <ul className="checkout-items" aria-label="Sản phẩm trong đơn hàng">
              {cart.items.map((item) => <li className="checkout-item" key={item.id}>
                <div className="checkout-item__image">{item.sku.imageUrl ? <img src={item.sku.imageUrl} alt="" /> : <span aria-hidden="true">D</span>}</div>
                <div className="checkout-item__details"><strong>{item.sku.product.name}</strong><span className="checkout-item__variant">Màu: {item.sku.color}</span><span>Số lượng: {item.quantity}</span></div>
                <strong className="checkout-item__total">{formatPrice(item.lineTotal)}</strong>
              </li>)}
            </ul>}
            {rulesetChange && <div className="checkout-preview-error" role="alert">
              <p>Quy tắc chọn đồ vừa cập nhật (phiên bản {rulesetChange.oldVersion ?? 'không rõ'} → {rulesetChange.newVersion ?? 'không rõ'}). Hãy tạo lại bộ để có số lượng đúng.</p>
              <Link className="cart-button" to="/tao-bo">Tạo lại bộ</Link>
            </div>}
            {requestError && <p className="checkout-preview-error" role="alert">{requestError}</p>}
            {requestError && cart?.items.length && province && !preview && <button type="button" className="cart-button" onClick={() => setPreviewRetryCount((count) => count + 1)}>Thử lại</button>}
            {loadingCart && <p role="status">Đang tải giỏ hàng…</p>}
            {!loadingCart && !cart?.items.length && <p>Giỏ hàng chưa có sản phẩm.</p>}
            {cart?.items.length && !province.trim() ? <p>Chọn tỉnh/thành để xem phí giao.</p> : null}
            {previewing && <p className="checkout-previewing" role="status">Đang cập nhật chi phí…</p>}
            {preview && province.trim() && (
              <div className="checkout-price-breakdown">
                <p><span>Tạm tính</span><strong>{formatPrice(preview.subtotal)}</strong></p>
                <p><span>Giảm giá sản phẩm</span><strong>−{formatPrice(preview.saleDiscount)}</strong></p>
                <p><span>Giảm giá voucher</span><strong>−{formatPrice(preview.voucher?.discount ?? 0)}</strong></p>
                <p><span>Đổi điểm thân thiết ({preview.pointsUsed ?? 0} điểm)</span><strong>−{formatPrice(preview.pointsDiscount ?? 0)}</strong></p>
                <p><span>Phí vận chuyển</span><strong>+{formatPrice(preview.shippingFee)}</strong></p>
                <p className="checkout-summary-total"><span>Tổng thanh toán</span><strong>{formatPrice(preview.total)}</strong></p>
              </div>
            )}
            {voucher && preview?.voucher?.valid && (preview.voucher.discount ?? 0) > 0 && !previewing && <small>Voucher đang áp dụng: <strong>{voucher}</strong></small>}
            {voucher && voucherError && <div role="alert"><p>Mã {voucher} chưa áp dụng được: {voucherError}</p><button type="button" className="cart-button" onClick={() => { saveVoucher(''); setVoucher(''); setVoucherError(''); setPreview(null); }}>Bỏ mã</button></div>}
          </section>
          <section className="checkout-summary space-y-3">
            <h2>Đổi điểm thân thiết</h2>
            <p>{pointBalance === null ? 'Đang tải số dư điểm…' : 'Bạn có ' + pointBalance + ' điểm. 1 điểm giảm 1.000đ tiền hàng.'}</p>
            {pointError && <p role="alert">{pointError}</p>}
            <label className="checkout-field" htmlFor="checkout-points"><span>Số điểm muốn đổi</span><input id="checkout-points" type="number" min="0" step="1" max={pointBalance ?? 0} value={pointsToUse} disabled={pointBalance === null || sending} onChange={event => { const value = Number(event.target.value); if (Number.isSafeInteger(value) && value >= 0 && value <= (pointBalance ?? 0)) { setPointsToUse(value); setPreview(null); } }} /></label>
            <p>Không giảm phí giao. Điểm được hoàn khi hủy hoặc hết hạn đơn.</p>
            {preview && <p>Điểm dự kiến nhận sau khi thanh toán và giao thành công: <strong>{preview.pointsToEarn ?? 0}</strong>.</p>}
          </section>
          <section className="checkout-help">
            <p>GIAO HÀNG DAYORA</p>
            <h2>Giao đúng nơi,<br />đi đúng lúc.</h2>
            <ul>
              <li>Phí giao và tổng tiền được tính theo địa chỉ của bạn.</li>
              <li>Đổi tỉnh/thành sẽ tự cập nhật chi phí.</li>
            </ul>
          </section>
        </aside>
      </div>
      {confirm && (
          <dialog className="confirm-dialog" aria-labelledby="confirm-title" ref={(element) => { if (element && !element.open) element.showModal(); }} onCancel={(event) => { event.preventDefault(); if (!sending) setConfirm(null); }}>
            <p className="confirm-eyebrow">ĐƠN HÀNG VỪA THAY ĐỔI</p>
            <h2 id="confirm-title">Xác nhận tổng tiền mới</h2>
            <p>Giá hoặc phí của đơn đã thay đổi. Vui lòng đối chiếu trước khi tiếp tục đặt hàng.</p>
            <div className="confirm-table">
              <div className="confirm-row confirm-head"><span>Khoản tiền</span><strong>Trước</strong><strong>Sau</strong></div>
              <div className="confirm-row"><span>Tiền hàng</span><del>{formatPrice(confirm.before.subtotal)}</del><strong>{formatPrice(confirm.after.subtotal)}</strong></div>
              <div className="confirm-row"><span>Phí giao</span><del>{formatPrice(confirm.before.shippingFee)}</del><strong>{formatPrice(confirm.after.shippingFee)}</strong></div>
              <div className="confirm-row confirm-total"><span>Tổng tiền</span><del>{formatPrice(confirm.before.total)}</del><strong>{formatPrice(confirm.after.total)}</strong></div>
            </div>
            {confirm.after.voucher && !confirm.after.voucher.valid && (
              <p className="confirm-warning">Voucher không còn áp dụng: {confirm.after.voucher.reason ?? 'Điều kiện voucher đã thay đổi.'}</p>
            )}
            <div className="confirm-actions">
              <button className="cart-button" type="button" autoFocus disabled={sending} onClick={() => setConfirm(null)}>Hủy đơn</button>
              <button className="cart-button cart-button-primary" type="button" disabled={sending} onClick={() => void acceptChanges()}>
                {sending ? 'Đang xử lý…' : 'Đồng ý thay đổi & Đặt hàng'}
              </button>
            </div>
          </dialog>
      )}
    </main>
  );
}

/**
 * Kiểm tra điều kiện truy cập rồi hiển thị biểu mẫu đặt hàng.
 */
export default function CheckoutPage() {
  const { user, loading } = useAuth();
  if (loading) return <main className="checkout-page"><p role="status">Đang kiểm tra đăng nhập…</p></main>;
  if (!user) return <Navigate to="/dang-nhap?next=/thanh-toan&reason=checkout" replace />;
  return <CheckoutForm key={user.id} user={user} />;
}
