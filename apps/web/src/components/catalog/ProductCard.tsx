import { forwardRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { formatPrice, type Product } from '../../lib/catalog';
import { useAuth } from '../../lib/auth';
import { addToCart } from '../../lib/cart';
import '../../catalog.css';

function ProductImage({ src, alt }: { src?: string | null; alt: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  return (
    <div className="catalog-image">
      {src && src !== failedSrc ? <img src={src} alt={alt} loading="lazy" onError={() => setFailedSrc(src)} /> : <span>Ảnh sản phẩm đang cập nhật</span>}
    </div>
  );
}

const ProductCard = forwardRef<HTMLElement, { product: Product; search?: string; showFrom?: boolean; quickAdd?: boolean }>(
  function ProductCard({ product, search = '', showFrom = false, quickAdd = false }, ref) {
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const [adding, setAdding] = useState(false);
    const [notice, setNotice] = useState('');
    const productPath = `/san-pham/${encodeURIComponent(product.slug)}${search}`;
    const image = product.skus.find((sku) => sku.imageUrl)?.imageUrl;
    const sku = product.skus.reduce<Product['skus'][number] | undefined>((lowest, current) => {
      const effective = current.salePrice !== null && current.salePrice < current.price ? current.salePrice : current.price;
      const previous = lowest && lowest.salePrice !== null && lowest.salePrice < lowest.price ? lowest.salePrice : lowest?.price;
      return previous === undefined || effective < previous ? current : lowest;
    }, undefined);
    const discounted = sku && sku.salePrice !== null && sku.salePrice < sku.price;

    async function quickAddToCart() {
      if (product.skus.length !== 1) { navigate(productPath); return; }
      const onlySku = product.skus[0];
      if (!onlySku.inStock || onlySku.availableStock <= 0) return;
      if (!user) {
        try { sessionStorage.setItem('dayora:pendingAdd', JSON.stringify({ skuId: onlySku.id, quantity: 1, at: Date.now() })); }
        catch { setNotice('Không thể lưu món đã chọn. Vui lòng đăng nhập rồi thử lại.'); return; }
        navigate(`/dang-nhap?next=${encodeURIComponent(productPath)}&reason=cart`);
        return;
      }
      setAdding(true);
      setNotice('');
      try { await addToCart(onlySku.id, 1); setNotice('Đã thêm vào giỏ.'); }
      catch (error) { setNotice(error instanceof Error ? error.message : 'Chưa thêm được vào giỏ.'); }
      finally { setAdding(false); }
    }

    return (
      <article ref={ref} className="catalog-card">
        <Link to={`/san-pham/${encodeURIComponent(product.slug)}${search}`} className="catalog-card__link">
          <ProductImage src={image} alt={product.name} />
          <div className="catalog-card__body"><h3>{product.name}</h3></div>
        </Link>
        <div className="catalog-card__footer">
          {sku ? <p className="catalog-card__price"><span>{showFrom ? 'Từ ' : ''}{formatPrice(discounted ? sku.salePrice! : sku.price)}</span>{discounted && <del>{formatPrice(sku.price)}</del>}</p> : <p className="catalog-card__price">Giá đang cập nhật</p>}
          {quickAdd && <button className="catalog-quick-add" type="button" aria-label={adding ? 'Đang thêm vào giỏ' : `Thêm ${product.name} vào giỏ`} title={adding ? 'Đang thêm vào giỏ' : 'Thêm vào giỏ'} disabled={loading || adding || product.skus.length === 0 || (product.skus.length === 1 && (!product.skus[0].inStock || product.skus[0].availableStock <= 0))} onClick={() => void quickAddToCart()}><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 4h2l2 11h10l3-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/></svg></button>}
        </div>
        {notice && <p className="catalog-card__notice" role="status">{notice}</p>}
      </article>
    );
  },
);

export default ProductCard;
