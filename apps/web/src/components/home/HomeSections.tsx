/**
 * Các phần danh mục, sản phẩm nổi bật, ưu đãi và thông tin hỗ trợ trên trang chủ.
 */

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import HomeStory from './HomeStory';
import { Link } from 'react-router-dom';
import ProductCard from '../catalog/ProductCard';
import { api } from '../../lib/api';
import type { Product } from '../../lib/catalog';
import KitPreview from './KitPreview';
import './home-sections.css';

type Promotion = { id: string; title: string; subtitle?: string | null; imageUrl: string | null; linkUrl?: string | null };
type Category = { id: string; code: string; name: string };
type Result<T> = { data: T | null; loading: boolean; error: boolean };

/**
 * Nạp dữ liệu trang chủ từ API và bỏ qua kết quả của lượt tải đã hủy.
 */
function useHomeData<T>(path: string) {
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<Result<T>>({ data: null, loading: true, error: false });
  useEffect(() => {
    let active = true;
    api<T>(path).then((data) => { if (active) setResult({ data, loading: false, error: false }); })
      .catch(() => { if (active) setResult({ data: null, loading: false, error: true }); });
    return () => { active = false; };
  }, [path, retry]);
  // Khi người dùng thử lại, xóa lỗi cũ và tăng bộ đếm để tải lại đúng đường dẫn.
  return { ...result, retry: () => { setResult({ data: null, loading: true, error: false }); setRetry((value) => value + 1); } };
}

const trips = [
  { code: 'PICNIC', title: 'Picnic ăn nhẹ', image: '/home/trip-picnic.jpg', description: 'Trải thảm dưới tán cây, chia nhau một bữa ngon.' },
  { code: 'DATE', title: 'Hẹn hò buổi chiều', image: '/home/trip-date.jpg', description: 'Một góc yên, hai chiếc ly và thời gian cho nhau.' },
  { code: 'BEACH', title: 'Đi biển trong ngày', image: '/home/trip-beach.jpg', description: 'Mang theo chút mát lành, đón cả trời nắng gió.' },
];
const categoryImages: Record<string, string> = { TM: '/home/fruit.jpg', BL: '/home/bottle.jpg', HD: '/products/DAY-HD-001.jpg', GN: '/products/DAY-GN-001.jpg', VS: '/products/DAY-VS-002.jpg', PK: '/products/DAY-PK-002.jpg' };
const categoryCodes = ['TM', 'BL', 'HD', 'GN', 'VS', 'PK'];

/**
 * Ghép các khối nội dung với dữ liệu sản phẩm và ưu đãi được trả từ máy chủ.
 */
export default function HomeSections() {
  const products = useHomeData<{ items: Product[] }>('/products');
  const bestsellers = useHomeData<{ items: Product[] }>('/products?sort=bestseller&limit=8');
  const categories = useHomeData<Category[]>('/categories');
  const promotions = useHomeData<Promotion[]>('/promotions');
  const [filter, setFilter] = useState('');
  const reducedMotion = useReducedMotion();
  const visibleProducts = (products.data?.items ?? []).filter((item) => !filter || item.category.code === filter).slice(0, 8);

  return (
    <div className="home-sections" data-anchor-ready={!products.loading && !bestsellers.loading && !categories.loading}>
      <nav className="home-section strip" aria-label="Nhóm hàng">

        {categories.loading ? <p role="status">Đang tải nhóm hàng...</p> : categories.error ? <p role="alert">Chưa tải được nhóm hàng. <button type="button" onClick={categories.retry}>Thử lại</button></p> : !categories.data?.some((category) => categoryCodes.includes(category.code)) ? <p>Hiện chưa có nhóm hàng.</p> : <div className="strip-viewport"><div className="strip-track">{[false, true].map((duplicate) => <ul className="strip-group" key={String(duplicate)} aria-hidden={duplicate || undefined}>{categoryCodes.flatMap((code) => { const category = categories.data?.find((item) => item.code === code); return category ? [<li key={category.id}><Link className="strip-card" tabIndex={duplicate ? -1 : undefined} to={`/san-pham?category=${encodeURIComponent(category.code)}`}><img src={categoryImages[category.code]} alt="" loading="lazy" /><span className="strip-copy"><strong>{category.name}</strong><small>Xem nhóm này <span aria-hidden="true">→</span></small></span></Link></li>] : []; })}</ul>)}</div></div>}
      </nav>
      <HomeStory />
      <section className="home-section home-kit" aria-labelledby="home-kit-title">
        <div className="kit-panel">
          <div className="kit-head"><div><p className="home-kicker">TẠO BỘ</p><h2 id="home-kit-title">Thử ngay: bộ đồ đúng số người</h2></div><p>Kể chuyến đi bằng một câu: AI hiểu nhu cầu, quy tắc DAYORA chọn từng món và cho bạn xem vì sao.</p></div>
          <KitPreview />
        </div>
      </section>
      <section className="home-section" id="products">
        <div className="home-section-head"><div><p className="home-kicker">Cửa hàng</p><h2>Tự chọn từng món</h2><p className="home-shelf-intro">Lọc theo nhóm đồ, xem giá và đặt từng món cho chuyến đi của bạn.</p></div></div>
        <div className="home-shelf-filters" role="group" aria-label="Lọc theo nhóm hàng"><button type="button" aria-pressed={filter === ''} onClick={() => setFilter('')}>Tất cả</button>{categoryCodes.map((code) => { const category = categories.data?.find((item) => item.code === code); return category ? <button type="button" key={code} aria-pressed={filter === code} onClick={() => setFilter(code)}>{category.name}</button> : null; })}</div>
        {categories.error && <p role="alert">Chưa tải được nhóm hàng. <button type="button" onClick={categories.retry}>Thử lại</button></p>}
        {products.loading ? <div className="home-shelf-skeletons" role="status" aria-label="Đang tải sản phẩm">{Array.from({ length: 8 }, (_, index) => <span key={index} aria-hidden="true" />)}</div> : products.error ? <p role="alert">Chưa tải được sản phẩm. <button type="button" onClick={products.retry}>Thử lại</button></p> : !visibleProducts.length ? <p role="status">Nhóm này chưa có sản phẩm.</p> : <motion.ul layout={!reducedMotion} className="home-shelf-grid" aria-label="Danh sách sản phẩm"><AnimatePresence initial={false}>{visibleProducts.map((product) => <motion.li layout={!reducedMotion} key={product.id} initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reducedMotion ? undefined : { opacity: 0 }}><ProductCard product={product} showFrom quickAdd appearance="shelf" /></motion.li>)}</AnimatePresence></motion.ul>}
        <Link className="home-shelf-more" to={filter ? `/san-pham?${new URLSearchParams({ category: filter }).toString()}` : '/san-pham'}>Xem tất cả sản phẩm <span aria-hidden="true">→</span></Link>
      </section>
      <section className="home-section" aria-labelledby="bestseller-title">
        <div className="home-section-head"><div><p className="home-kicker">ĐƯỢC YÊU THÍCH TẠI DAYORA</p><h2 id="bestseller-title">Bán chạy</h2><p className="home-shelf-intro">Những món đồ được chọn nhiều cho các chuyến đi.</p></div></div>
        {bestsellers.loading ? <div className="home-shelf-skeletons" role="status" aria-label="Đang tải sản phẩm bán chạy">{Array.from({ length: 8 }, (_, index) => <span key={index} aria-hidden="true" />)}</div> : bestsellers.error ? <p role="alert">Chưa tải được sản phẩm bán chạy. <button type="button" onClick={bestsellers.retry}>Thử lại</button></p> : !bestsellers.data?.items.length ? <p role="status">Hiện chưa có sản phẩm bán chạy.</p> : <ul className="home-shelf-grid" aria-label="Sản phẩm bán chạy">{bestsellers.data.items.slice(0, 8).map((product) => <li key={product.id}><ProductCard product={product} showFrom quickAdd appearance="shelf" /></li>)}</ul>}
      </section>
      <section className="home-section home-trips" id="trips-title">
        <div className="home-trips-head"><div><p className="home-kicker">Ba chuyến đi</p><h2>Mỗi chuyến đi một bộ đồ</h2></div><p className="home-trips-intro">Bắt đầu từ chuyến đi bạn đang tính, DAYORA lo phần còn lại.</p></div>
        <div className="home-trip-grid" role="region" aria-label="Danh sách chuyến đi" tabIndex={0}>{trips.map((trip) => <Link className="home-trip" key={trip.code} to={`/tao-bo?scenario=${trip.code}`}><img src={trip.image} alt="" loading="lazy" /><div className="home-trip-copy"><h3>{trip.title}</h3><p>{trip.description}</p><span>Tạo bộ {trip.title.toLocaleLowerCase('vi')} →</span></div></Link>)}</div>
      </section>
      <section className="home-section home-offers" id="promotions">
        <div className="home-offers-layout"><div className="home-offer-panel"><h2>Ưu đãi đang có</h2>
          {promotions.loading ? <p role="status">Đang tải ưu đãi...</p> : promotions.error ? <p role="alert">Chưa tải được ưu đãi. <button type="button" onClick={promotions.retry}>Thử lại</button></p> : !promotions.data?.length ? <p>Hiện chưa có ưu đãi đang áp dụng.</p> : <div className="home-promotion-list">{promotions.data.map((promotion) => <article key={promotion.id}>{promotion.imageUrl && <img src={promotion.imageUrl} alt="" loading="lazy" />}<div><h3>{promotion.title}</h3>{promotion.subtitle && <p>{promotion.subtitle}</p>}<Link to={`/uu-dai/${encodeURIComponent(promotion.id)}`}>Xem ưu đãi →</Link></div></article>)}</div>}</div>
          <div className="home-shipping-panel"><h2>Phí giao hàng</h2><dl><div><dt>Nội thành TP.HCM</dt><dd>20.000đ</dd></div><div><dt>Ngoại thành TP.HCM</dt><dd>30.000đ</dd></div><div><dt>Tỉnh khác</dt><dd>40.000đ</dd></div></dl><p className="home-shipping-note">Miễn phí giao trong TP.HCM cho đơn từ 500.000đ sau giảm giá.</p></div></div>
      </section>
      <section className="home-cta" id="cta" aria-labelledby="home-cta-title"><div className="home-cta__copy"><h2 id="home-cta-title">Cuối tuần này đi đâu?</h2><p>Soạn bộ đồ trong vài phút, phần còn lại để dành cho chuyến đi.</p></div><div className="home-cta__actions"><Link to="/tao-bo">Tạo bộ cho chuyến đi <span aria-hidden="true">→</span></Link><Link to="/san-pham">Xem sản phẩm</Link></div></section>
    </div>
  );
}
