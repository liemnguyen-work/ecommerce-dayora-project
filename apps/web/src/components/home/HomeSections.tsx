import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';
import { Link } from 'react-router-dom';
import ProductCard from '../catalog/ProductCard';
import { api } from '../../lib/api';
import type { Product } from '../../lib/catalog';
import KitPreview from './KitPreview';
import './home-sections.css';

type Promotion = { id: string; title: string; subtitle?: string | null; imageUrl: string | null; linkUrl?: string | null };
type Category = { id: string; code: string; name: string };
type Result<T> = { data: T | null; loading: boolean; error: boolean };

function useHomeData<T>(path: string) {
  const [retry, setRetry] = useState(0);
  const [result, setResult] = useState<Result<T>>({ data: null, loading: true, error: false });
  useEffect(() => {
    let active = true;
    api<T>(path).then((data) => { if (active) setResult({ data, loading: false, error: false }); })
      .catch(() => { if (active) setResult({ data: null, loading: false, error: true }); });
    return () => { active = false; };
  }, [path, retry]);
  return { ...result, retry: () => { setResult({ data: null, loading: true, error: false }); setRetry((value) => value + 1); } };
}

const chapters = [
  { tab: 'Chọn chuyến đi', title: 'Hôm nay mình đi đâu?', text: 'Một buổi picnic, một cuộc hẹn hay một ngày bên biển? Hãy bắt đầu bằng chuyến đi bạn mong đợi.', image: '/home/story-1.jpg' },
  { tab: 'Cho biết số người', title: 'Đi cùng những ai?', text: 'Chia sẻ số người và ngân sách dự kiến để DAYORA cùng bạn chuẩn bị vừa đủ cho cả nhóm.', image: '/home/story-2.jpg' },
  { tab: 'Nhận bộ gợi ý', title: 'Để DAYORA gợi ý', text: 'Một bộ đồ được gợi ý theo chuyến đi và những món bạn đã có sẵn, kèm lý do cho từng lựa chọn.', image: '/home/story-3.jpg' },
  { tab: 'Đổi món, đặt hàng', title: 'Chỉnh theo ý bạn', text: 'Chọn lại món phù hợp, hoàn tất đơn hàng và dành thời gian cho những khoảnh khắc bên nhau.', image: '/home/story-4.jpg' },
];
function ChapterProgress({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const scaleX = useTransform(progress, [index / 4, (index + 1) / 4], [0, 1], { clamp: true });
  return <span className="story-progress"><motion.span style={{ scaleX }} /></span>;
}
function HomeStory() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [active, setActive] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (value) => setActive(Math.min(3, Math.floor(value * 4))));
  const chapter = chapters[active];
  return <section ref={ref} className="home-story-section" id="story" aria-label="Hành trình cùng DAYORA">
    <div className="story-sticky"><div className="story-content">
      <div className="story-copy"><p className="home-kicker">MỘT NGÀY CÙNG DAYORA</p><p className="story-count"><span>0{active + 1}</span> <span>HÀNH TRÌNH<br />CỦA BẠN / 04</span></p><AnimatePresence mode="wait" initial={false}><motion.div key={active} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: .3 }}><h2>{chapter.title}</h2><p>{chapter.text}</p><div className="story-caption"><span aria-hidden="true">✳</span> MỖI CHUYẾN ĐI ĐỀU CÓ MỘT CÂU CHUYỆN</div></motion.div></AnimatePresence></div>
      <div className="story-image"><AnimatePresence mode="wait" initial={false}><motion.img key={chapter.image} src={chapter.image} alt="" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: .3 }} /></AnimatePresence><div className="story-image-label"><span>DAYORA · ĐI MỘT NGÀY</span><strong>{chapter.tab}</strong></div><span className="story-image-spark" aria-hidden="true">✳</span></div>
    </div><ol className="story-tabs">{chapters.map((item, index) => <li key={item.tab} className={active === index ? 'is-active' : ''}><span>0{index + 1}</span><strong>{item.tab}</strong><ChapterProgress progress={scrollYProgress} index={index} /></li>)}</ol></div>
    <div className="story-mobile"><p className="home-kicker">MỘT NGÀY CÙNG DAYORA</p><h2>Hành trình của bạn, thật nhẹ nhàng.</h2><ol aria-label="Bốn bước chuẩn bị chuyến đi" tabIndex={0}>{chapters.map((item, index) => <li key={item.tab}><img src={item.image} alt="" loading="lazy" /><div><span>BƯỚC 0{index + 1} · {item.tab}</span><h3>{item.title}</h3><p>{item.text}</p></div></li>)}</ol><p className="story-swipe-hint">Vuốt ngang để xem các bước →</p></div>
  </section>;
}
const trips = [
  { code: 'PICNIC', title: 'Picnic ăn nhẹ', image: '/home/trip-picnic.jpg', description: 'Một khoảng xanh, vài món ngon và thời gian bên những người thương.' },
  { code: 'DATE', title: 'Hẹn hò buổi chiều', image: '/home/trip-date.jpg', description: 'Chuẩn bị một buổi hẹn dịu dàng, gọn nhẹ mà vẫn đầy bất ngờ.' },
  { code: 'BEACH', title: 'Đi biển trong ngày', image: '/home/trip-beach.jpg', description: 'Mang theo những món cần thiết và tận hưởng nắng gió bên biển.' },
];
const categoryIcons: Record<string, string> = { TM: '▦', BL: '◒', HD: '▣', GN: '◈', VS: '✳', PK: '◇' };
const categoryCodes = ['TM', 'BL', 'HD', 'GN', 'VS', 'PK'];

export default function HomeSections() {
  const products = useHomeData<{ items: Product[] }>('/products');
  const bestsellers = useHomeData<{ items: Product[] }>('/products?sort=bestseller&limit=8');
  const categories = useHomeData<Category[]>('/categories');
  const promotions = useHomeData<Promotion[]>('/promotions');
  const [filter, setFilter] = useState('');
  const reducedMotion = useReducedMotion();
  const visibleProducts = (products.data?.items ?? []).filter((item) => !filter || item.category.code === filter).slice(0, 8);

  return (
    <div className="home-sections">
      <nav className="home-section strip" aria-label="Nhóm hàng">
        <div className="strip-heading"><div><p className="home-kicker">KHÁM PHÁ DAYORA</p><h2>Chọn món cho cuộc vui</h2></div><span>Những điều nhỏ, cho một ngày thật trọn vẹn ✦</span></div>
        {categories.loading ? <p role="status">Đang tải nhóm hàng...</p> : categories.error ? <p role="alert">Chưa tải được nhóm hàng. <button type="button" onClick={categories.retry}>Thử lại</button></p> : !categories.data?.some((category) => categoryCodes.includes(category.code)) ? <p>Hiện chưa có nhóm hàng.</p> : <div className="strip-viewport"><div className="strip-track">{[false, true].map((duplicate) => <ul className="strip-group" key={String(duplicate)} aria-hidden={duplicate || undefined}>{categoryCodes.flatMap((code) => { const category = categories.data?.find((item) => item.code === code); return category ? [<li key={category.id}><Link className="strip-card" tabIndex={duplicate ? -1 : undefined} to={`/san-pham?category=${encodeURIComponent(category.code)}`}><span className="strip-icon" aria-hidden="true">{categoryIcons[category.code]}</span><span className="strip-copy"><strong>{category.name}</strong><small>Xem nhóm này <span aria-hidden="true">→</span></small></span></Link></li>] : []; })}</ul>)}</div></div>}
      </nav>
      <HomeStory />
      <section className="home-section home-kit" aria-labelledby="home-kit-title">
        <div className="kit-panel">
          <div className="kit-head"><div><p className="home-kicker">TẠO BỘ</p><h2 id="home-kit-title">Thử ngay: bộ đồ đúng số người</h2></div><p>Kể chuyến đi bằng một câu: AI hiểu nhu cầu, quy tắc DAYORA chọn từng món và cho bạn xem vì sao.</p></div>
          <KitPreview />
        </div>
      </section>
      <section className="home-section" id="products">
        <div className="home-section-head"><div><p className="home-kicker">CỬA HÀNG DAYORA</p><h2>Tự chọn từng món</h2><p className="home-shelf-intro">Những món đồ nhỏ xinh, sẵn sàng đồng hành cùng chuyến đi của bạn.</p></div></div>
        <div className="home-shelf-filters" role="group" aria-label="Lọc theo nhóm hàng"><button type="button" aria-pressed={filter === ''} onClick={() => setFilter('')}>Tất cả</button>{categoryCodes.map((code) => { const category = categories.data?.find((item) => item.code === code); return category ? <button type="button" key={code} aria-pressed={filter === code} onClick={() => setFilter(code)}>{category.name}</button> : null; })}</div>
        {categories.error && <p role="alert">Chưa tải được nhóm hàng. <button type="button" onClick={categories.retry}>Thử lại</button></p>}
        {products.loading ? <div className="home-shelf-skeletons" role="status" aria-label="Đang tải sản phẩm">{Array.from({ length: 8 }, (_, index) => <span key={index} aria-hidden="true" />)}</div> : products.error ? <p role="alert">Chưa tải được sản phẩm. <button type="button" onClick={products.retry}>Thử lại</button></p> : !visibleProducts.length ? <p role="status">Nhóm này chưa có sản phẩm.</p> : <motion.ul layout={!reducedMotion} className="home-shelf-grid" aria-label="Danh sách sản phẩm"><AnimatePresence initial={false}>{visibleProducts.map((product) => <motion.li layout={!reducedMotion} key={product.id} initial={reducedMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={reducedMotion ? undefined : { opacity: 0 }}><ProductCard product={product} showFrom /></motion.li>)}</AnimatePresence></motion.ul>}
        <Link className="home-shelf-more" to={filter ? `/san-pham?${new URLSearchParams({ category: filter }).toString()}` : '/san-pham'}>Xem tất cả sản phẩm <span aria-hidden="true">→</span></Link>
      </section>
      <section className="home-section" aria-labelledby="bestseller-title">
        <div className="home-section-head"><div><p className="home-kicker">ĐƯỢC YÊU THÍCH TẠI DAYORA</p><h2 id="bestseller-title">Bán chạy</h2><p className="home-shelf-intro">Những món đồ được chọn nhiều cho các chuyến đi.</p></div></div>
        {bestsellers.loading ? <div className="home-shelf-skeletons" role="status" aria-label="Đang tải sản phẩm bán chạy">{Array.from({ length: 4 }, (_, index) => <span key={index} aria-hidden="true" />)}</div> : bestsellers.error ? <p role="alert">Chưa tải được sản phẩm bán chạy. <button type="button" onClick={bestsellers.retry}>Thử lại</button></p> : !bestsellers.data?.items.length ? <p role="status">Hiện chưa có sản phẩm bán chạy.</p> : <ul className="home-shelf-grid" aria-label="Sản phẩm bán chạy">{bestsellers.data.items.slice(0, 8).map((product) => <li key={product.id}><ProductCard product={product} showFrom /></li>)}</ul>}
      </section>
      <section className="home-section home-trips" id="trips-title">
        <p className="home-kicker">BA CHUYẾN ĐI · VÔ VÀN KỶ NIỆM</p><h2>Mỗi chuyến đi một bộ đồ</h2><p className="home-trips-intro">Chọn một cuộc vui, để DAYORA giúp bạn chuẩn bị phần còn lại.</p>
        <div className="home-trip-grid" role="region" aria-label="Danh sách chuyến đi" tabIndex={0}>{trips.map((trip) => <Link className="home-trip" key={trip.code} to={`/tao-bo?scenario=${trip.code}`}><img src={trip.image} alt="" loading="lazy" /><div className="home-trip-copy"><h3>{trip.title}</h3><p>{trip.description}</p><span>Tạo bộ {trip.title.toLocaleLowerCase('vi')} →</span></div></Link>)}</div>
      </section>
      <section className="home-section home-offers" id="promotions">
        <div className="home-offers-layout"><div className="home-offer-panel"><p className="home-kicker">MỘT CHÚT NIỀM VUI</p><h2>Ưu đãi đang có</h2>
          {promotions.loading ? <p role="status">Đang tải ưu đãi...</p> : promotions.error ? <p role="alert">Chưa tải được ưu đãi. <button type="button" onClick={promotions.retry}>Thử lại</button></p> : !promotions.data?.length ? <p>Hiện chưa có ưu đãi đang áp dụng.</p> : <div className="home-promotion-list">{promotions.data.map((promotion) => <article key={promotion.id}>{promotion.imageUrl && <img src={promotion.imageUrl} alt="" loading="lazy" />}<div><h3>{promotion.title}</h3>{promotion.subtitle && <p>{promotion.subtitle}</p>}{promotion.linkUrl && (/^\/(?!\/)/.test(promotion.linkUrl) ? <Link to={promotion.linkUrl}>Xem ưu đãi →</Link> : /^https?:\/\//i.test(promotion.linkUrl) ? <a href={promotion.linkUrl} target="_blank" rel="noopener noreferrer">Xem ưu đãi →</a> : null)}</div></article>)}</div>}</div>
          <div className="home-shipping-panel"><p className="home-kicker">GIAO HÀNG CÙNG DAYORA</p><h2>Phí giao hàng</h2><p>Chuẩn bị cho chuyến đi, bắt đầu từ một đơn hàng thật nhẹ nhàng.</p><dl><div><dt>Nội thành TP.HCM</dt><dd>20.000đ</dd></div><div><dt>Ngoại thành TP.HCM</dt><dd>30.000đ</dd></div><div><dt>Tỉnh khác</dt><dd>40.000đ</dd></div></dl><p className="home-shipping-note">Miễn phí giao trong TP.HCM cho đơn từ 500.000đ sau giảm giá.</p></div></div>
      </section>
      <section className="home-cta" id="cta" aria-labelledby="home-cta-title"><div className="home-cta__copy"><p className="home-cta__eyebrow">SẴN SÀNG LÊN ĐƯỜNG?</p><h2 id="home-cta-title">Cuối tuần này đi đâu?</h2><p>Soạn bộ đồ trong vài phút, phần còn lại để dành cho chuyến đi.</p></div><div className="home-cta__actions"><Link to="/tao-bo">Tạo bộ cho chuyến đi <span aria-hidden="true">→</span></Link><Link to="/san-pham">Xem sản phẩm</Link></div></section>
    </div>
  );
}
