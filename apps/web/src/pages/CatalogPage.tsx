/**
 * Trang danh sách sản phẩm với tìm kiếm, bộ lọc, sắp xếp và trạng thái tải.
 */

import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import ProductCard from '../components/catalog/ProductCard';
import { api } from '../lib/api';
import { catalogQuery, type CatalogResult, type Category } from '../lib/catalog';
import '../catalog.css';
import './catalog-page.css';

/**
 * Đồng bộ bộ lọc với truy vấn và hiển thị danh mục theo phản hồi API.
 */
export default function CatalogPage() {
  const navigate = useNavigate();
  const [aiError, setAiError] = useState('');
  const [params, setParams] = useSearchParams();
  const query = catalogQuery(params).toString();
  const [result, setResult] = useState<CatalogResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<'filter' | 'connection' | 'other' | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryError, setCategoryError] = useState(false);
  const [formError, setFormError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(() => window.matchMedia('(min-width: 1024px)').matches);

  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    /**
     * Cập nhật trường bộ lọc đang thao tác và quản lý trạng thái lọc tương ứng.
     */
    const onChange = (event: MediaQueryListEvent) => setFiltersOpen(event.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    let active = true;
    api<Category[]>('/categories')
      .then((data) => { if (active) setCategories(data); })
      .catch(() => { if (active) setCategoryError(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    // URL thay đổi phải thay ngay danh sách cũ bằng trạng thái tải.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true);
    api<CatalogResult>(`/products${query ? `?${query}` : ''}`)
      .then((data) => { if (active) { setResult(data); setError(null); } })
      .catch((err: unknown) => { if (active) { const status = (err as { status?: number })?.status; setResult(null); setError(status === 400 ? 'filter' : status === 0 || (status !== undefined && status >= 500) ? 'connection' : 'other'); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [query, retryCount]);

  /**
   * Thực hiện lại lượt tải danh mục bị lỗi.
   */
  function retry() {
    setLoading(true);
    setRetryCount((count) => count + 1);
  }

  /**
   * Áp dụng bộ lọc hiện tại và cập nhật truy vấn danh mục.
   */
  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = catalogQuery(new FormData(event.currentTarget));
    const min = next.get('minPrice');
    const max = next.get('maxPrice');
    if (min !== null && max !== null && Number(min) > Number(max)) {
      setFormError('Giá tối thiểu không được lớn hơn giá tối đa.');
      return;
    }
    setFormError('');
    setParams(next);
  }

  /**
   * Đưa các bộ lọc về trạng thái ban đầu.
   */
  function clearFilters() {
    if (!query) return;
    setFormError('');
    setParams(new URLSearchParams());
  }

  return (
    <main className="catalog-page">
      <form className="catalog-ai" onSubmit={(event) => { event.preventDefault(); const text = String(new FormData(event.currentTarget).get('mo-ta') ?? '').trim(); if (text.length < 3) { setAiError('Vui lòng nhập ít nhất 3 ký tự.'); return; } setAiError(''); navigate(`/tao-bo?${new URLSearchParams({ 'mo-ta': text }).toString()}`); }}>
        <label htmlFor="catalog-ai-text"><span aria-hidden="true">✦</span> Chưa biết chọn gì?</label>
        <div className="catalog-ai-fields"><input id="catalog-ai-text" name="mo-ta" minLength={3} maxLength={300} required placeholder="Kể chuyến đi, ví dụ: 5 người đi biển, tầm 900k" aria-describedby={aiError ? 'catalog-ai-error' : undefined} aria-invalid={!!aiError} /><button type="submit">AI lên bộ <span aria-hidden="true">→</span></button></div>
        {aiError && <p id="catalog-ai-error" className="catalog-ai-error" role="alert">{aiError}</p>}
      </form>
      <div className="catalog-layout">
        <aside aria-label="Tìm kiếm và bộ lọc">
          <details className="catalog-filters" open={filtersOpen} onToggle={(event) => setFiltersOpen(event.currentTarget.open)}>
            <summary>Bộ lọc <span aria-hidden="true">⌄</span></summary>
            <form key={query} onSubmit={applyFilters} className="catalog-filter-form">
              <label>Tìm kiếm<input name="q" type="search" defaultValue={params.get('q') ?? ''} placeholder="Tìm sản phẩm..." /></label>
              <label>Nhóm hàng<select key={categories.map(category => category.code).join('|')} name="category" defaultValue={params.get('category') ?? ''}><option value="">Tất cả nhóm hàng</option>{categories.map((category) => <option key={category.id} value={category.code}>{category.name}</option>)}</select></label>
              {categoryError && <p role="alert">Chưa tải được nhóm hàng. Vui lòng tải lại trang.</p>}
              <div className="catalog-filter-pair"><label>Chuyến đi<select name="scenario" defaultValue={params.get('scenario') ?? ''}><option value="">Tất cả chuyến đi</option><option value="PICNIC">Picnic</option><option value="DATE">Hẹn hò</option><option value="BEACH">Đi biển</option></select></label><label>Chất liệu<input name="material" defaultValue={params.get('material') ?? ''} placeholder="Nhập chất liệu" /></label></div>
              <fieldset><legend>Khoảng giá (₫)</legend><div className="catalog-price-inputs"><label>Tối thiểu<input name="minPrice" type="number" min="0" step="1" defaultValue={params.get('minPrice') ?? ''} placeholder="0" /></label><label>Tối đa<input name="maxPrice" type="number" min="0" step="1" defaultValue={params.get('maxPrice') ?? ''} placeholder="Không giới hạn" /></label></div></fieldset>
              <div className="catalog-filter-pair"><label>Sức chứa<select name="capacity" defaultValue={params.get('capacity') ?? ''}><option value="">Tất cả</option>{[2, 4, 6, 8].map((n) => <option key={n} value={n}>{n} người</option>)}</select></label>
              <label>Kích thước (cm)<input name="size" pattern="[0-9]+x[0-9]+(x[0-9]+)?" defaultValue={params.get('size') ?? ''} placeholder="Ví dụ: 200x150" title="Nhập kích thước dạng 200x150 hoặc 200x150x10" /></label></div>
              <label>Sắp xếp<select name="sort" defaultValue={params.get('sort') ?? ''}><option value="">Mặc định</option><option value="price_asc">Giá thấp đến cao</option><option value="price_desc">Giá cao đến thấp</option></select></label>
              {formError && <p className="catalog-filter-error" role="alert">{formError}</p>}
              <div className="catalog-filter-actions"><button type="submit">Áp dụng bộ lọc</button><button type="button" className="catalog-clear-filters" onClick={clearFilters} disabled={!query}>Xóa bộ lọc</button></div>
            </form>
          </details>
        </aside>
        <section className="catalog-results" aria-labelledby="catalog-products-heading" aria-busy={loading}><header className="catalog-heading"><div><h1 id="catalog-products-heading">Mang theo vừa đủ.</h1><p>Chọn từng món cho buổi picnic, cuộc hẹn chiều hay một ngày bên biển.</p></div>{!loading && !error && result && <p className="catalog-count" aria-live="polite">{result.total} sản phẩm</p>}</header>{loading ? <div className="catalog-message" role="status">Đang tìm sản phẩm phù hợp…</div> : error ? <div className="catalog-message catalog-message-error" role="alert">{error === 'filter' ? <><h2>Bộ lọc chưa hợp lệ{Number(params.get('minPrice')) > Number(params.get('maxPrice')) && params.has('maxPrice') ? ': giá tối thiểu lớn hơn giá tối đa' : '.'}</h2><button type="button" onClick={clearFilters}>Xóa bộ lọc</button></> : <><h2>Chưa tải được danh mục sản phẩm</h2><p>{error === 'connection' ? 'Kết nối đang gián đoạn.' : 'Không thể tải danh mục.'}</p>{error === 'connection' && <button type="button" onClick={retry}>Thử lại</button>}</>}</div> : !result?.items.length ? <div className="catalog-message" role="status"><h2>Không có sản phẩm phù hợp với bộ lọc hiện tại</h2><p>Hãy thử xóa bớt tiêu chí lọc.</p></div> : <><div className="catalog-grid">{result.items.map((product) => <ProductCard key={product.id} product={product} search={query ? `?${query}` : ''} showFrom quickAdd appearance="catalog" />)}</div></>}</section>
      </div>
    </main>
  );
}
