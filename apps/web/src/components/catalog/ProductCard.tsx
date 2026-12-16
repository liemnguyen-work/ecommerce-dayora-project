/**
 * Thẻ sản phẩm, ảnh, giá bán và thao tác thêm nhanh vào giỏ.
 */

import { forwardRef, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatPrice, type Product } from '../../lib/catalog';
import { useAuth } from '../../lib/auth';
import { addToCart } from '../../lib/cart';
import '../../catalog.css';
import { cardSku, discountLabel, hasSale } from '../../lib/product-price';
import './product-discount.css';

/**
 * Hiển thị ảnh sản phẩm và xử lý trường hợp ảnh không tải được.
 */
function ProductImage({ src, alt }: { src?: string | null; alt: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return (
    <div className="catalog-image">
      {src && src !== failedSrc ? <img src={src} alt={alt} loading="lazy" onError={() => setFailedSrc(src)} /> : <span>Ảnh sản phẩm đang cập nhật</span>}
    </div>
  );
}

const ProductCard = forwardRef<HTMLElement, { product: Product; search?: string; showFrom?: boolean; quickAdd?: boolean; disabled?: boolean; onQuickAdd?: (product: Product) => Promise<void>; appearance?: 'default' | 'catalog' | 'shelf' }>(
  /**
   * Chọn SKU hiển thị, trình bày giá gốc/giảm và cung cấp liên kết chi tiết cùng nút thêm vào giỏ.
   */
  function ProductCard({ product, search = '', showFrom = false, quickAdd = false, disabled = false, onQuickAdd, appearance = 'default' }, ref) {
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const [adding, setAdding] = useState(false);
    const [notice, setNotice] = useState('');
    const locked = useRef(false);
    const openCard = appearance !== 'default';
    const productPath = `/san-pham/${encodeURIComponent(product.slug)}${search}`;
    const image = product.skus.find((sku) => sku.imageUrl)?.imageUrl;
    const sku = cardSku(product);
    const discounted = sku && hasSale(sku);
    const badge = sku && discountLabel(sku);

    /**
     * Kiểm tra phiên đăng nhập và SKU khả dụng trước khi gửi yêu cầu thêm nhanh.
     */
    async function quickAddToCart() {
      if (locked.current || disabled) return;
      if (product.skus.length !== 1) { navigate(productPath); return; }
      const onlySku = product.skus[0];
      if (!onlySku.inStock || onlySku.availableStock <= 0) return;
      if (!user) {
        try { sessionStorage.setItem('dayora:pendingAdd', JSON.stringify({ skuId: onlySku.id, quantity: 1, at: Date.now() })); }
        catch { setNotice('Không thể lưu món đã chọn. Vui lòng đăng nhập rồi thử lại.'); return; }
        navigate(`/dang-nhap?next=${encodeURIComponent(productPath)}&reason=cart`);
        return;
      }
      locked.current = true;
      setAdding(true);
      setNotice('');
      try { if (onQuickAdd) await onQuickAdd(product); else await addToCart(onlySku.id, 1); setNotice('Đã thêm vào giỏ.'); }
      catch (error) { setNotice(error instanceof Error ? error.message : 'Chưa thêm được vào giỏ.'); }
      finally { locked.current = false; setAdding(false); }
    }

    return (
      <article ref={ref} className={openCard ? 'catalog-card catalog-card--open' : 'catalog-card'}>
        <Link to={`/san-pham/${encodeURIComponent(product.slug)}${search}`} className="catalog-card__link">
          <div className="catalog-card__media"><ProductImage src={image} alt={product.name} />{openCard && badge && <span className="product-discount">{badge}</span>}</div>
          <div className="catalog-card__body">{openCard && <p className="catalog-card__category">{product.category.name}</p>}<h3>{product.name}</h3></div>
        </Link>
        <div className="catalog-card__footer">
          {!openCard && badge && <span className="product-discount">{badge}</span>}
          {sku ? <p className="catalog-card__price"><span>{showFrom ? 'Từ ' : ''}{formatPrice(discounted ? sku.salePrice! : sku.price)}</span>{discounted && <del>{formatPrice(sku.price)}</del>}</p> : <p className="catalog-card__price">Giá đang cập nhật</p>}
          {openCard && <Link to={productPath} className="catalog-card__detail" aria-label={'Xem chi tiết ' + product.name}><span aria-hidden="true">↗</span></Link>}
          {quickAdd && <button className="catalog-quick-add" type="button" aria-busy={adding} data-state={adding ? 'adding' : notice === 'Đã thêm vào giỏ.' ? 'added' : 'idle'} aria-label={adding ? 'Đang thêm vào giỏ' : product.skus.length > 1 ? `Chọn biến thể ${product.name}` : `Thêm ${product.name} vào giỏ`} title={adding ? 'Đang thêm vào giỏ' : 'Thêm vào giỏ'} disabled={disabled || loading || adding || product.skus.length === 0 || (product.skus.length === 1 && (!product.skus[0].inStock || product.skus[0].availableStock <= 0))} onClick={() => void quickAddToCart()}>{openCard ? <span>{adding ? 'Đang thêm…' : notice === 'Đã thêm vào giỏ.' ? '✓ Đã thêm vào giỏ' : '+ Thêm vào giỏ'}</span> : <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 4h2l2 11h10l3-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/></svg>}</button>}
        </div>
        {notice && <p className="catalog-card__notice" role="status">{notice}</p>}
      </article>
    );
  },
);

export default ProductCard;
