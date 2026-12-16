/**
 * Giỏ hàng, voucher, sản phẩm gợi ý và kết quả tính thử đơn từ máy chủ.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  getCart,
  addToCart,
  notifyCartChanged,
  previewOrder,
  removeCartItem,
  savedVoucher,
  saveVoucher,
  updateCartItem,
  type Cart,
  type CartWarning,
  type Preview,
} from '../lib/cart';
import { useAuth } from '../lib/auth';
import { api } from '../lib/api';
import { formatPrice } from '../lib/catalog';
import '../catalog.css';
import CartRecommendations from '../components/cart/CartRecommendations';
import type { Product } from '../lib/catalog';

/**
 * Chuyển lỗi thao tác giỏ thành thông báo hiển thị được.
 */
function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Không thể cập nhật giỏ hàng.';
}

/**
 * Chọn thông báo phù hợp cho trường hợp áp dụng voucher thất bại.
 */
function voucherError(error: unknown, code: string): string {
  if (typeof error === 'object' && error !== null && 'body' in error) {
    const body = error.body;
    if (typeof body === 'object' && body !== null && 'missing' in body && typeof body.missing === 'number' && body.missing > 0) {
      return `Cần thêm ${formatPrice(body.missing)} để dùng mã ${code}.`;
    }
  }
  return errorMessage(error);
}

/**
 * Diễn giải cảnh báo tính lại đơn để người dùng hiểu phần dữ liệu cần điều chỉnh.
 */
function warningLabel(warning: CartWarning | undefined): string | null {
  if (warning?.type === 'OUT_OF_STOCK') return 'Sản phẩm hiện đã hết hàng.';
  if (warning?.type === 'INSUFFICIENT_STOCK') return 'Số lượng trong giỏ vượt tồn kho khả dụng.';
  return null;
}

/**
 * Ghép kết quả tính thử từ máy chủ với các dòng giỏ để hiển thị nhất quán.
 */
async function cartWithPreview(code: string) {
  const nextCart = await getCart();
  if (!nextCart.items.length) return { nextCart, nextPreview: null, previewError: null };
  try {
    return {
      nextCart,
      nextPreview: await previewOrder(nextCart, code),
      previewError: null,
    };
  } catch (previewError) {
    return { nextCart, nextPreview: null, previewError };
  }
}

/**
 * Điều phối tải giỏ, tính thử tiền, thay đổi số lượng và xác nhận xóa dòng.
 */
export default function CartPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [voucher, setVoucher] = useState(savedVoucher);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [pendingRemoval, setPendingRemoval] = useState<{ id: string | null; productName: string } | null>(null);
  const removeDialogRef = useRef<HTMLDialogElement>(null);
  const recommendationLock = useRef(false);

  /**
   * Thêm món gợi ý và làm mới giỏ cùng số tiền tính thử.
   */
  async function addRecommendation(product: Product) {
    if (busy || recommendationLock.current) return;
    recommendationLock.current = true;
    setBusy(true);
    try {
      const latest = await getCart();
      if (latest.items.some(item => item.sku.product.id === product.id)) {
        throw new Error('Sản phẩm đã có trong giỏ. Không tăng số lượng tự động.');
      }
      if (product.skus.length !== 1) throw new Error('Vui lòng chọn biến thể tại trang sản phẩm.');
      await addToCart(product.skus[0].id, 1, true);
      await refresh();
    } finally { recommendationLock.current = false; setBusy(false); }
  }

  /**
   * Đọc lại giỏ và kết quả tính thử, chỉ cập nhật lượt yêu cầu mới nhất.
   */
  const refresh = useCallback(async (code = savedVoucher()) => {
    try {
      const { nextCart, nextPreview, previewError } = await cartWithPreview(code);
      setCart(nextCart);
      setPreview(nextPreview);
      if (code && (previewError || !nextPreview?.voucher?.valid)) saveVoucher('');
      setError(previewError ? errorMessage(previewError) : '');
    } catch (requestError) {
      setCart(null);
      setError(errorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;

    let active = true;
    cartWithPreview(savedVoucher())
      .then(({ nextCart, nextPreview, previewError }) => {
        if (!active) return;
        setCart(nextCart);
        setPreview(nextPreview);
        if (savedVoucher() && (previewError || !nextPreview?.voucher?.valid)) saveVoucher('');
        setError(previewError ? errorMessage(previewError) : '');
      })
      .catch((requestError: unknown) => {
        if (!active) return;
        setCart(null);
        setError(errorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  /**
   * Gửi số lượng mới, xử lý giới hạn tồn kho và tải lại tổng tiền.
   */
  async function change(id: string, quantity: number) {
    if (quantity < 1) return;
    setBusy(true);
    setError('');
    try {
      await updateCartItem(id, quantity);
      await refresh();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  /**
   * Xóa dòng hàng đã xác nhận và cập nhật lại giỏ.
   */
  async function remove(id: string) {
    setBusy(true);
    setError('');
    try {
      await removeCartItem(id);
      await refresh();
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  /**
   * Mở hộp xác nhận với đúng dòng hàng người dùng muốn xóa.
   */
  function askBeforeRemoving(id: string, productName: string) {
    setPendingRemoval({ id, productName });
    removeDialogRef.current?.showModal();
  }

  /**
   * Đóng hộp xác nhận khi chưa có yêu cầu xóa đang chạy.
   */
  function closeRemoveDialog() {
    removeDialogRef.current?.close();
  }

  /**
   * Thực hiện xóa dòng đang được xác nhận và xử lý kết quả thao tác.
   */
  async function confirmRemoval() {
    if (!pendingRemoval) return;
    const id = pendingRemoval.id;
    closeRemoveDialog();
    if (id) { await remove(id); return; }
    setBusy(true);
    setError('');
    try {
      await api('/cart', { method: 'DELETE' });
      notifyCartChanged();
      await refresh(voucher);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  /**
   * Kiểm tra mã được nhập bằng API tính thử thay vì tự tính mức giảm tại trình duyệt.
   */
  async function applyVoucher() {
    if (!cart) return;
    const code = voucher.trim().toUpperCase();
    setVoucher(code);
    saveVoucher('');
    setPreview(null);
    setBusy(true);
    setError('');
    try {
      const nextPreview = await previewOrder(cart, code);
      setPreview(nextPreview);
      if (code && nextPreview.voucher?.valid) saveVoucher(code);
    } catch (requestError) {
      setError(voucherError(requestError, code));
    } finally {
      setBusy(false);
    }
  }

  /**
   * Kích hoạt tải lại dữ liệu giỏ sau lỗi.
   */
  function retry() {
    setLoading(true);
    setError('');
    void refresh();
  }

  if (authLoading) return <main className="cart-page"><p role="status">Đang kiểm tra đăng nhập…</p></main>;

  if (!user) {
    return (
      <main className="cart-page page-empty">
        <p className="cart-eyebrow">DAYORA · GIỎ HÀNG</p>
        <h1>Đăng nhập để xem giỏ hàng</h1>
        <p>Giỏ hàng được lưu theo tài khoản để bạn tiếp tục trên mọi thiết bị.</p>
        <div className="cart-empty-actions">
          <Link className="cart-button cart-button-primary" to="/dang-nhap?next=/gio-hang">Đăng nhập</Link>
          <Link className="cart-button" to="/san-pham">Xem sản phẩm</Link>
        </div>
      </main>
    );
  }

  if (loading) return <main className="cart-page"><p role="status">Đang tải giỏ hàng…</p></main>;

  if (error && !cart) {
    return (
      <main className="cart-page page-empty">
        <h1>Chưa tải được giỏ hàng</h1>
        <p role="alert">{error}</p>
        <button className="cart-button cart-button-primary" type="button" onClick={retry}>Thử lại</button>
      </main>
    );
  }

  if (!cart?.items.length) {
    return (
      <main className="cart-page page-empty">
        <p className="cart-eyebrow">DAYORA · GIỎ HÀNG</p>
        <h1>Giỏ hàng đang trống</h1>
        <p>Chọn vài món phù hợp để chuyến đi trong ngày thêm trọn vẹn.</p>
        <div className="cart-empty-actions">
          <Link className="cart-button cart-button-primary" to="/san-pham">Xem sản phẩm</Link>
          <Link className="cart-button" to="/tao-bo">Tạo bộ cho chuyến đi</Link>
        </div>
      </main>
    );
  }

  const hasOutOfStock = cart.warnings.some((warning) => warning.type === 'OUT_OF_STOCK' || warning.type === 'INSUFFICIENT_STOCK');

  return (
    <main className="cart-page">
      <header className="cart-heading">
        <p className="cart-eyebrow">DAYORA · CHUYẾN ĐI TRONG NGÀY</p>
        <h1>Giỏ hàng</h1>
        <p>Kiểm tra lại sản phẩm và số lượng trước khi tiếp tục.</p>
        <button className="cart-remove" type="button" disabled={busy} onClick={() => { setPendingRemoval({ id: null, productName: '' }); removeDialogRef.current?.showModal(); }}>Xóa giỏ</button>
      </header>
      {error && <p className="cart-error" role="alert">{error}</p>}
      {hasOutOfStock && (
        <div className="cart-stock-alert" role="alert">
          <span className="cart-stock-alert-icon" aria-hidden="true">!</span>
          <div><strong>Cần điều chỉnh giỏ hàng</strong><p>Một số sản phẩm đã hết hàng hoặc vượt số lượng còn lại. Hãy điều chỉnh trước khi thanh toán nhé.</p></div>
        </div>
      )}
      <div className="cart-layout">
        <ul className="cart-lines" aria-busy={busy}>
          {cart.items.map((item) => {
            const warning = warningLabel(cart.warnings.find((entry) => entry.skuId === item.sku.id));
            const productName = item.sku.product.name;
            const totalForSku = cart.items.filter((entry) => entry.sku.id === item.sku.id).reduce((sum, entry) => sum + entry.quantity, 0);
            const productUrl = `/san-pham/${encodeURIComponent(item.sku.product.slug)}`;
            return (
              <li className="cart-line" key={item.id}>
                <Link className="cart-line-image" to={productUrl}>
                  {item.sku.imageUrl ? <img src={item.sku.imageUrl} alt={productName} /> : <span aria-hidden="true">DAYORA</span>}
                </Link>
                <div className="cart-line-info">
                  <Link className="cart-line-name" to={productUrl}>{productName}</Link>
                  <p>Màu: {item.sku.color}</p>
                  <p>Đơn giá: {formatPrice(item.sku.effectivePrice)}</p>
                  {warning && <p className="cart-item-stock-warning" role="status"><span aria-hidden="true">!</span>{warning}</p>}
                </div>
                <div className="cart-line-actions">
                  <div className="product-qty" aria-label={`Số lượng ${productName}`}>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => item.quantity === 1
                        ? askBeforeRemoving(item.id, productName)
                        : void change(item.id, item.quantity - 1)}
                      aria-label={`Giảm số lượng ${productName}`}
                    >−</button>
                    <input
                      key={item.quantity}
                      className="cart-quantity-input"
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="99"
                      step="1"
                      defaultValue={item.quantity}
                      disabled={busy}
                      aria-label={`Số lượng ${productName}`}
                      onBlur={(event) => {
                        const value = event.currentTarget.valueAsNumber;
                        event.currentTarget.value = String(item.quantity);
                        if (!Number.isInteger(value) || value < 1 || value > 99) {
                          setError('Vui lòng nhập số lượng từ 1 đến 99.');
                          return;
                        }
                        if (value !== item.quantity) void change(item.id, value);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault();
                          event.currentTarget.blur();
                        }
                        if (event.key === 'Escape') {
                          event.currentTarget.value = String(item.quantity);
                          event.currentTarget.blur();
                        }
                      }}
                    />
                    <button type="button" disabled={busy || !item.sku.inStock || totalForSku >= item.sku.availableStock || item.quantity >= 99} onClick={() => void change(item.id, item.quantity + 1)} aria-label={`Tăng số lượng ${productName}`}>+</button>
                  </div>
                  <button className="cart-remove" type="button" disabled={busy} onClick={() => askBeforeRemoving(item.id, productName)}>Xóa</button>
                </div>
                <strong className="cart-line-total">{formatPrice(item.lineTotal)}</strong>
              </li>
            );
          })}
        </ul>
        <aside className="cart-summary" aria-label="Tóm tắt giỏ hàng">
          <h2>Tạm tính</h2>
          <form className="voucher-form" onSubmit={(event) => { event.preventDefault(); void applyVoucher(); }}>
            <label htmlFor="voucher-code">Mã voucher</label>
            <div>
              <input id="voucher-code" value={voucher} onChange={(event) => setVoucher(event.target.value)} placeholder="Ví dụ: DAYORA10" autoComplete="off" />
              <button type="submit" disabled={busy}>Áp dụng</button>
            </div>
          </form>
          {preview?.voucher && (
            <p className={preview.voucher.valid ? 'voucher-result voucher-result-valid' : 'voucher-result voucher-result-invalid'} role="status">
              {preview.voucher.valid
                ? <><strong>Áp dụng thành công</strong><span>Mã {preview.voucher.code ?? voucher}{preview.voucher.percentOff != null ? ` giảm ${preview.voucher.percentOff}%` : ''} · Tiết kiệm {formatPrice(preview.voucher.discount ?? 0)}</span></>
                : typeof preview.voucher.missing === 'number' && preview.voucher.missing > 0
                  ? `Cần thêm ${formatPrice(preview.voucher.missing)} để dùng mã ${preview.voucher.code ?? voucher}.`
                  : preview.voucher.reason}
            </p>
          )}
          <div className="cart-price-breakdown">
            <p><span>Tiền hàng</span><strong>{formatPrice(preview?.subtotal ?? cart.subtotal)}</strong></p>
            {preview?.voucher?.valid && <p className="cart-discount"><span>Voucher {preview.voucher.percentOff != null ? `(${preview.voucher.percentOff}%)` : ''}</span><strong>−{formatPrice(preview.voucher.discount ?? 0)}</strong></p>}
            {preview && <p><span>Phí giao {preview.shippingIsEstimate ? 'tạm tính' : ''}</span><strong>+{formatPrice(preview.shippingFee)}</strong></p>}
          </div>
          <p className="cart-summary-total"><span>Tổng dự kiến</span><strong>{formatPrice(preview?.total ?? cart.subtotal)}</strong></p>
          <small>Đã gồm phí giao tạm tính. Tổng tiền sẽ được xác nhận khi bạn đặt hàng.</small>
          {hasOutOfStock && <p className="cart-summary-stock-warning" role="status"><span aria-hidden="true">!</span><span>Điều chỉnh hoặc xóa sản phẩm chưa đủ hàng để tiếp tục thanh toán.</span></p>}
          <button
            type="button"
            className="catalog-button cta-glow cart-checkout"
            disabled={busy || hasOutOfStock}
            onClick={() => navigate('/thanh-toan')}
          >
            Thanh toán {preview ? formatPrice(preview.total) : ''} <span aria-hidden="true">→</span>
          </button>
        </aside>
      </div>
      <CartRecommendations productIds={cart.items.map(item => item.sku.product.id)} disabled={busy} onAdd={addRecommendation} />
      <dialog
        ref={removeDialogRef}
        className="cart-remove-dialog"
        aria-labelledby="cart-remove-title"
        onClose={() => setPendingRemoval(null)}
      >
        <div className="cart-remove-dialog-content">
          <p className="cart-eyebrow">DAYORA · GIỎ HÀNG</p>
          <h2 id="cart-remove-title">{pendingRemoval?.id === null ? 'Xóa toàn bộ giỏ hàng?' : 'Xoá sản phẩm khỏi giỏ?'}</h2>
          <p>
            {pendingRemoval?.id === null ? 'Bạn có chắc muốn xóa tất cả sản phẩm trong giỏ?' : <>Bạn có chắc muốn xoá <strong>{pendingRemoval?.productName ?? 'sản phẩm'}</strong> khỏi giỏ?</>}
          </p>
          <div className="cart-remove-dialog-actions">
            <button className="cart-button cart-button-keep" type="button" autoFocus onClick={closeRemoveDialog}>Giữ lại</button>
            <button className="cart-button cart-button-danger" type="button" onClick={() => void confirmRemoval()}>Xoá</button>
          </div>
        </div>
      </dialog>
    </main>
  );
}
