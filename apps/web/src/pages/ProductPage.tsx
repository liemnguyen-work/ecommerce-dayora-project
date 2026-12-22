/**
 * Chi tiết sản phẩm, chọn SKU, thêm giỏ và đọc đánh giá công khai.
 */

import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { addToCart } from '../lib/cart';
import { formatPrice, type Category, type Product, type Sku } from '../lib/catalog';
import ProductCard from '../components/catalog/ProductCard';
import '../catalog.css';

type ProductDetail = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  guide: string | null;
  scenarios: string[];
  material: string | null;
  category: Category;
  skus: (Sku & { unit: string; lengthCm: number | null; widthCm: number | null; heightCm: number | null; volumeMl: number | null; capacityPeople: number | null })[];
  related: Product[];
};

type CartNotice = {
  ok: boolean;
  text: string;
};

const PENDING_ADD_KEY = 'dayora:pendingAdd';
const PENDING_ADD_TTL = 30 * 60 * 1000;

/**
 * Lưu ý định thêm giỏ có thời hạn để tiếp tục sau đăng nhập.
 */
function savePendingAdd(skuId: string, quantity: number) {
  sessionStorage.setItem(PENDING_ADD_KEY, JSON.stringify({ skuId, quantity, at: Date.now() }));
}

interface Reviews {
  items: {
    id: string;
    rating: number;
    comment: string | null;
    author?: string;
    userName?: string;
    user?: { fullName: string };
    createdAt: string;
  }[];
  average: number;
  count: number;
  page: number;
}

/**
 * Tải dữ liệu sản phẩm và vô hiệu hóa phản hồi khi người dùng chuyển trang hoặc thử lại.
 */
function useCatalogApi<T>(path: string) {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: boolean }>({
    data: null,
    loading: true,
    error: false,
  });

  useEffect(() => {
    let active = true;
    api<T>(path)
      .then((data) => {
        if (active) setState({ data, loading: false, error: false });
      })
      .catch(() => {
        if (active) setState({ data: null, loading: false, error: true });
      });
    return () => { active = false; };
  }, [path]);

  return state;
}

/**
 * Quản lý tải trang đánh giá và trạng thái xem thêm.
 */
function ProductReviews({ slug }: { slug: string }) {
  const { data, loading, error } = useCatalogApi<Reviews>(
    `/products/${encodeURIComponent(slug)}/reviews`,
  );
  const [additional, setAdditional] = useState<Reviews['items']>([]);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const loadingLock = useRef(false);
  const active = useRef(true);
  useEffect(() => { active.current = true; return () => { active.current = false; }; }, []);

  /**
   * Tải trang đánh giá tiếp theo, chặn yêu cầu trùng và loại bản ghi đã có.
   */
  async function loadMore() {
    if (loadingLock.current) return;
    loadingLock.current = true;
    setLoadingMore(true);
    setMoreError(false);
    try {
      const next = await api<Reviews>(`/products/${encodeURIComponent(slug)}/reviews?page=${lastPage + 1}`);
      if (!active.current) return;
      setAdditional(existing => {
        const seen = new Set([...(data?.items ?? []), ...existing].map(item => item.id));
        return [...existing, ...next.items.filter(item => !seen.has(item.id))];
      });
      setLastPage(next.page);
      setTotal(next.count);
    } catch {
      if (active.current) setMoreError(true);
    } finally {
      loadingLock.current = false;
      if (active.current) setLoadingMore(false);
    }
  }
  const roundedAverage = data ? Math.round(data.average) : 0;
  const items = [...(data?.items ?? []), ...additional];

  return (
    <section aria-labelledby="product-reviews" className="product-reviews">
      <div className="reviews-title">
        <div>
          <p className="font-semibold uppercase tracking-widest text-berry">Trải nghiệm thực tế</p>
          <h2 id="product-reviews">Đánh giá sản phẩm</h2>
        </div>
        {data && data.count > 0 && (
          <p className="reviews-summary">
            <span
              className="review-stars"
              role="img"
              aria-label={`${data.average.toFixed(1)} trên 5 sao`}
            >
              {'★'.repeat(roundedAverage)}
            </span>
            <span>{data.average.toFixed(1)}/5 · {data.count} đánh giá</span>
          </p>
        )}
      </div>

      {loading && <p role="status" aria-busy="true" className="rounded-2xl border border-leaf bg-white p-6 text-ink/70">Đang tải đánh giá…</p>}
      {error && <p role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">Chưa tải được đánh giá. Vui lòng thử lại sau.</p>}
      {data?.count === 0 && (
        <p className="rounded-2xl border border-leaf bg-white p-6 text-ink/65">
          Chưa có đánh giá. Bạn có thể đánh giá sau khi nhận hàng.
        </p>
      )}
      {data && data.count > 0 && (
        <ul className="review-list" aria-label="Danh sách đánh giá sản phẩm">
          {items.map((review) => (
            <li key={review.id} className="review-card">
              <div className="review-card-heading">
                <div>
                  <p className="font-bold">
                    {review.user?.fullName ?? review.author ?? review.userName ?? 'Khách hàng DAYORA'}
                  </p>
                  <span className="review-stars" aria-label={`${review.rating} sao`}>
                    {'★'.repeat(review.rating)}
                  </span>
                </div>
                <time className="review-date" dateTime={review.createdAt}>
                  {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                </time>
              </div>
              {review.comment && <p className="review-comment">{review.comment}</p>}
            </li>
          ))}
        </ul>
      )}
      {moreError && <p role="alert" className="mt-4 text-berry">Chưa tải được đánh giá tiếp theo. Vui lòng thử lại.</p>}
      {data && lastPage * 10 < (total ?? data.count) && <button type="button" className="catalog-button mt-4" disabled={loadingMore} onClick={() => { void loadMore(); }}>{loadingMore ? 'Đang tải…' : 'Xem thêm đánh giá'}</button>}
    </section>
  );
}

/**
 * Hiển thị sản phẩm, SKU, giá và điều kiện số lượng có thể thêm vào giỏ.
 */
function ProductDetails({ product }: { product: ProductDetail }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { search } = location;
  const scenarioLabels: Record<string, string> = { PICNIC: 'Picnic', DATE: 'Hẹn hò', BEACH: 'Đi biển' };
  const scenarios = (product.scenarios ?? []).map((value) => scenarioLabels[value] ?? value);
  const [selectedId, setSelectedId] = useState(product.skus[0]?.id);
  const [quantity, setQuantity] = useState(1);
  const [quantityInput, setQuantityInput] = useState('1');
  const [notice, setNotice] = useState<CartNotice | null>(null);
  const [adding, setAdding] = useState(false);
  const sku = product.skus.find((item) => item.id === selectedId);
  const available = Boolean(sku?.inStock && sku.availableStock > 0);
  const maxQty = Math.max(1, Math.min(99, sku?.availableStock ?? 1));
  const specs: [string, string | number | null | undefined][] = [
    ['Mã biến thể', sku?.code], ['Màu sắc', sku?.color], ['Chất liệu', product.material],
    ['Dài (cm)', sku?.lengthCm], ['Rộng (cm)', sku?.widthCm], ['Cao (cm)', sku?.heightCm],
    ['Dung tích (ml)', sku?.volumeMl], ['Sức chứa (người)', sku?.capacityPeople],
  ];

  useEffect(() => {
    if (!user) return;
    void api('/me/viewed', {
      method: 'POST',
      body: JSON.stringify({ productId: product.id }),
    }).catch(() => undefined);
  }, [user, product.id]);

  useEffect(() => {
    if (!user) return;
    let raw: string | null;
    try {
      raw = sessionStorage.getItem(PENDING_ADD_KEY);
      if (!raw) return;
      const pending: unknown = JSON.parse(raw);
      if (!pending || typeof pending !== 'object') throw new Error('Invalid pending cart item');
      const { skuId, quantity: pendingQuantity, at } = pending as Record<string, unknown>;
      if (typeof skuId !== 'string' || !Number.isInteger(pendingQuantity) ||
          typeof pendingQuantity !== 'number' || pendingQuantity < 1 || pendingQuantity > 99 ||
          typeof at !== 'number' || !Number.isFinite(at) || at > Date.now() || Date.now() - at >= PENDING_ADD_TTL) {
        sessionStorage.removeItem(PENDING_ADD_KEY);
        return;
      }
      const pendingSku = product.skus.find((item) => item.id === skuId);
      if (!pendingSku) return;
      // Xóa yêu cầu tạm trước khi gọi API để tránh thêm giỏ hai lần khi tải lại hoặc render lại.
      sessionStorage.removeItem(PENDING_ADD_KEY);
      void addToCart(skuId, pendingQuantity)
        .then(() => {
          setSelectedId(skuId);
          setQuantity(pendingQuantity);
          setQuantityInput(String(pendingQuantity));
          setNotice({ ok: true, text: `Đã thêm ${pendingQuantity} × ${product.name} (${pendingSku.color}) vào giỏ.` });
        })
        .catch((error: unknown) => setNotice({ ok: false, text: error instanceof Error ? error.message : 'Chưa thêm được vào giỏ. Vui lòng thử lại.' }));
    } catch {
      try { sessionStorage.removeItem(PENDING_ADD_KEY); } catch { /* Trình duyệt chặn truy cập bộ nhớ phiên nên không thể xóa yêu cầu thêm giỏ tạm. */ }
    }
  }, [user, product]);

  /**
   * Giới hạn số lượng nhập theo SKU và mức tồn khả dụng đang hiển thị.
   */
  function updateQuantity(value: number) {
    const next = Math.max(1, Math.min(maxQty, value));
    setQuantity(next);
    setQuantityInput(String(next));
  }

  /**
   * Lưu ý định nếu chưa đăng nhập hoặc gửi thêm giỏ với SKU, số lượng đã chọn.
   */
  async function handleAddToCart() {
    if (!sku || !available) return;
    if (!user) {
      try {
        savePendingAdd(sku.id, quantity);
      } catch {
        setNotice({ ok: false, text: 'Không thể lưu món đã chọn. Vui lòng đăng nhập rồi thêm lại.' });
        return;
      }
      const next = `${location.pathname}${location.search}`;
      navigate(`/dang-nhap?next=${encodeURIComponent(next)}&reason=cart`);
      return;
    }

    setAdding(true);
    setNotice(null);
    try {
      await addToCart(sku.id, quantity);
      setNotice({ ok: true, text: `Đã thêm ${quantity} × ${product.name} (${sku.color}) vào giỏ.` });
    } catch (error) {
      setNotice({ ok: false, text: error instanceof Error ? error.message : 'Chưa thêm được vào giỏ.' });
    } finally {
      setAdding(false);
    }
  }
  return (
    <>
    <nav aria-label="Đường dẫn" className="mb-6 flex flex-wrap gap-2 text-sm"><Link className="underline" to={`/san-pham${search}`}>Sản phẩm</Link><span aria-hidden="true">/</span><Link className="underline" to={`/san-pham?${new URLSearchParams({ category: product.category.code })}`}>{product.category.name}</Link><span aria-hidden="true">/</span><span aria-current="page">{product.name}</span></nav>
    <article className="grid min-w-0 gap-8 md:grid-cols-2">
      <div className="min-w-0 overflow-hidden rounded-3xl bg-leaf">
        {sku?.imageUrl ? <img className="h-full w-full object-cover" src={sku.imageUrl} alt={product.name} /> : <p className="p-8">Ảnh sản phẩm đang cập nhật.</p>}
      </div>
      <div className="min-w-0 space-y-4 break-words">
        <p className="font-semibold text-berry">{product.category.name}</p>
        <h1 className="text-3xl font-bold">{product.name}</h1>
        {sku && <p className="flex flex-wrap items-baseline gap-3"><span className="text-2xl font-bold text-berry">{formatPrice(sku.effectivePrice)}</span>{sku.salePrice !== null && sku.salePrice < sku.price && <del className="text-base text-ink/70"><span className="sr-only">Giá gốc: </span>{formatPrice(sku.price)}</del>}</p>}
        {product.description?.trim() && <p>{product.description}</p>}
        {scenarios.length > 0 && <p><strong>Phù hợp:</strong> {scenarios.join(', ')}</p>}
        <p>Miễn phí giao trong TP.HCM cho đơn từ 500.000đ · <Link to="/tao-bo" className="font-semibold underline">Tạo bộ có món này</Link></p>
        <fieldset className="space-y-3">
          <legend className="font-bold">Chọn biến thể</legend>
          <div className="flex flex-wrap gap-2">{product.skus.map((item) => (
            <button key={item.id} type="button" aria-pressed={item.id === selectedId} onClick={() => { setSelectedId(item.id); setQuantity(1); setQuantityInput('1'); setNotice(null); }} className="rounded-full border border-ink px-4 py-2 aria-pressed:bg-ink aria-pressed:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry">
              {item.color || item.code}{(!item.inStock || item.availableStock <= 0) && ' · Hết hàng'}
            </button>
          ))}</div>
        </fieldset>
        <p className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${available ? 'bg-leaf text-ink' : 'bg-red-50 text-red-800'}`}><span aria-hidden="true" className={`h-2 w-2 rounded-full ${available ? 'bg-green-700' : 'bg-red-700'}`} />{available ? `Còn ${sku?.availableStock} ${sku?.unit}` : 'Tạm hết hàng'}</p>
        <div className="space-y-2">
          <p className="font-bold">Số lượng</p>
          <div className="inline-flex items-center overflow-hidden rounded-full border border-ink/30" aria-label="Chọn số lượng">
            <button type="button" aria-label="Giảm số lượng" disabled={!available || quantity <= 1} onClick={() => updateQuantity(quantity - 1)} className="h-11 w-11 text-xl disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-berry">−</button>
            <input type="text" inputMode="numeric" aria-label="Số lượng" disabled={!available} value={quantityInput} onChange={(event) => { const value = event.target.value; if (/^\d*$/.test(value)) { setQuantityInput(value); if (value) setQuantity(Math.max(1, Math.min(maxQty, Number(value) || 1))); } }} onBlur={() => updateQuantity(quantityInput ? Number(quantityInput) || 1 : 1)} className="w-14 bg-transparent text-center font-semibold focus-visible:outline-2 focus-visible:outline-berry" />
            <button type="button" aria-label="Tăng số lượng" disabled={!available || quantity >= maxQty} onClick={() => updateQuantity(quantity + 1)} className="h-11 w-11 text-xl disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-berry">+</button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" disabled={!available || adding} onClick={() => void handleAddToCart()} className="catalog-button cta-glow product-add">{adding ? 'Đang thêm…' : available ? 'Thêm vào giỏ hàng' : 'Tạm hết hàng'}</button>
          <Link className="rounded-full px-3 py-2 font-semibold text-ink underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-berry" to={`/san-pham${search}`}>← Về danh mục</Link>
        </div>
        {notice && <p role={notice.ok ? 'status' : 'alert'} className={`product-notice ${notice.ok ? 'is-ok' : 'is-error'}`}>{notice.text} {notice.ok && <Link to="/gio-hang">Xem giỏ hàng →</Link>}</p>}
      </div>
    </article>
    {product.guide?.trim() && <section aria-labelledby="product-guide" className="mt-12 rounded-2xl border border-leaf bg-white p-6"><h2 id="product-guide" className="mb-3 text-2xl font-bold">Mang theo &amp; sử dụng</h2><p className="whitespace-pre-line">{product.guide}</p></section>}
    <section aria-labelledby="product-specs" className="mt-16">
      <h2 id="product-specs" className="mb-5 text-2xl font-bold">Thông số sản phẩm</h2>
      <dl className="overflow-hidden rounded-2xl border border-leaf bg-white">
        {specs.filter(([, value]) => value !== null && value !== undefined && value !== '').map(([label, value]) => (
          <div key={label} className="grid grid-cols-2 gap-4 border-b border-leaf px-5 py-3 last:border-b-0"><dt className="font-semibold">{label}</dt><dd>{value}</dd></div>
        ))}
      </dl>
    </section>
    {product.related?.length > 0 && <section aria-labelledby="related-products" className="mt-16"><h2 id="related-products" className="mb-6 text-2xl font-bold">Cùng bạn ra ngoài</h2><div className="catalog-grid">{product.related.map((item) => <ProductCard key={item.id} product={item} search={search} />)}</div></section>}
    <ProductReviews slug={product.slug} />
    </>
  );
}

/**
 * Phân biệt các trạng thái đang tải, không tìm thấy, lỗi và sản phẩm có dữ liệu.
 */
function ProductContent({ slug }: { slug: string }) {
  const { search } = useLocation();
  const [retryCount, setRetryCount] = useState(0);
  const [state, setState] = useState<{ loading: boolean; data: ProductDetail | null; notFound?: boolean }>({ loading: true, data: null });

  useEffect(() => {
    let active = true;
    api<ProductDetail>(`/products/${encodeURIComponent(slug)}`)
      .then((data) => { if (active) setState({ loading: false, data }); })
      .catch((error: unknown) => { if (active) setState({ loading: false, data: null, notFound: (error as { status?: number })?.status === 404 }); });
    return () => { active = false; };
  }, [slug, retryCount]);

  if (state.loading) return <p role="status" aria-busy="true">Đang tải chi tiết sản phẩm…</p>;
  if (!state.data) return (
    <div role="alert" className="space-y-4 rounded-3xl border border-leaf bg-white p-8">
      <h1 className="text-2xl font-bold">{state.notFound ? 'Không tìm thấy sản phẩm' : 'Sản phẩm chưa khả dụng'}</h1>
      {!state.notFound && <><p>Kết nối có thể đang gián đoạn.</p><button className="rounded-full bg-berry px-5 py-3 font-semibold text-white" type="button" onClick={() => { setState({ loading: true, data: null }); setRetryCount((count) => count + 1); }}>Thử lại</button></>}
      <div><Link className="underline" to={`/san-pham${search}`}>← Về danh mục</Link></div>
    </div>
  );
  return <ProductDetails key={state.data.id} product={state.data} />;
}

/**
 * Đọc slug từ tuyến và khởi tạo trang chi tiết sản phẩm.
 */
export default function ProductPage() {
  const { slug = '' } = useParams();
  return <main className="mx-auto min-h-screen max-w-6xl px-4 py-12 text-ink sm:px-8"><ProductContent key={slug} slug={slug} /></main>;
}
