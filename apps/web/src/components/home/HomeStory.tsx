/**
 * Phần minh họa hành trình chọn chuyến đi, nhận bộ và đặt hàng.
 */

import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform, type MotionValue } from 'motion/react';
const chapters = [
  { tab: 'Chọn chuyến đi', title: 'Hôm nay mình đi đâu?', text: 'Picnic ăn nhẹ, hẹn hò buổi chiều hay một ngày ra biển. Mỗi chuyến đi cần một bộ đồ khác nhau.', image: '/home/story-1.jpg' },
  { tab: 'Cho biết số người', title: 'Đi cùng những ai?', text: 'Từ 1 đến 8 người. Đồ cá nhân như bình, hộp tính theo đầu người. Thảm tính đủ chỗ cho cả nhóm.', image: '/home/story-2.jpg' },
  { tab: 'Nhận bộ gợi ý', title: 'Để DAYORA gợi ý', text: 'DAYORA gợi ý các món thiết yếu theo bộ quy tắc, kèm các món tùy chọn để bạn thêm nếu cần.', image: '/home/story-3.jpg' },
  { tab: 'Đổi món, đặt hàng', title: 'Chỉnh theo ý bạn', text: 'Chọn lại món phù hợp, hoàn tất đơn hàng và dành thời gian cho những khoảnh khắc bên nhau.', image: '/home/story-4.jpg' },
];
/**
 * Hiển thị bước đang chọn và cho phép chuyển sang một bước khác.
 */
function ChapterProgress({ progress, index }: { progress: MotionValue<number>; index: number }) {
  const scaleX = useTransform(progress, [index / 4, (index + 1) / 4], [0, 1], { clamp: true });
  return <span className="story-progress"><motion.span style={{ scaleX }} /></span>;
}
/**
 * Đồng bộ nội dung, ảnh và tiến trình theo bước hành trình hiện tại.
 */
export default function HomeStory() {
  const ref = useRef<HTMLElement>(null); const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const [active, setActive] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', value => setActive(Math.min(3, Math.floor(value * 4))));
  const chapter = chapters[active];
  /**
   * Chuyển bước hành trình và ghi nhận thao tác lựa chọn của người dùng.
   */
  function select(index: number) {
    const node = ref.current; if (!node) return;
    const top = node.getBoundingClientRect().top + window.scrollY;
    const distance = node.offsetHeight - window.innerHeight;
    window.scrollTo({ top: top + distance * ((index + .1) / 4), behavior: reduced ? 'auto' : 'smooth' });
  }
  return <section ref={ref} className="home-story-section" id="story" aria-label="Cách soạn một chuyến đi">
    <div className="story-sticky">
      <p className="home-kicker story-kicker">Một ngày cùng DAYORA</p>
      <div className="story-content"><div className="story-copy">
        <div className="story-step-label"><strong>{String(active + 1).padStart(2, '0')}</strong><span>Hành trình<br />của bạn / 04</span></div>
        <AnimatePresence mode="wait" initial={false}><motion.div key={active} initial={{ opacity: 0, y: reduced ? 0 : 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: reduced ? 0 : -10 }} transition={{ duration: reduced ? 0 : .22 }}><h2>{chapter.title}</h2><p>{chapter.text}</p></motion.div></AnimatePresence>
        <p className="story-caption"><span aria-hidden="true">✳</span>Mỗi chuyến đi đều có một câu chuyện</p>
      </div><div className="story-image"><AnimatePresence mode="wait" initial={false}><motion.img key={chapter.image} src={chapter.image} alt="" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .25 }} /></AnimatePresence></div></div>
      <ol className="story-tabs">{chapters.map((item, index) => <li key={item.tab} className={active === index ? 'is-active' : ''}><button type="button" aria-current={active === index ? 'step' : undefined} onClick={() => select(index)}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>{item.tab}</button><ChapterProgress progress={scrollYProgress} index={index} /></li>)}</ol>
    </div>
    <div className="story-mobile"><p className="home-kicker">Cách soạn một chuyến đi</p><h2>Bốn bước, sẵn sàng lên đường.</h2><ol aria-label="Bốn bước chuẩn bị chuyến đi" tabIndex={0}>{chapters.map((item,index) => <li key={item.tab}><img src={item.image} alt="" loading="lazy" /><div><span>Bước {index + 1} / 4</span><h3>{item.title}</h3><p>{item.text}</p></div></li>)}</ol><p className="story-swipe-hint">Vuốt ngang để xem các bước →</p></div>
  </section>;
}
