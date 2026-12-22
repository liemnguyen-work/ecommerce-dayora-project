/**
 * Trang chủ, phần giới thiệu mở đầu và các khối nội dung mua sắm.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import StaggeredText from '../components/home/StaggeredText';
import HomeSections from '../components/home/HomeSections';
import { HeroNumbers, HeroKitExample } from '../components/home/HeroOverview';
import './home-hero.css';

/**
 * Phủ lớp trang trí lên ảnh chờ để phần mở đầu đồng bộ với khung hình giới thiệu.
 */
function HeroPosterOverlay() {
  return (
    <div className="home-hero-poster-overlay" aria-hidden="true">
      <div className="home-hero-poster-overlay-frame" />
    </div>
  );
}

let introSeenThisLoad = false;

/**
 * Ghép phần mở đầu với các khối giới thiệu, danh mục và tạo bộ.
 */
export default function HomePage() {
  const { hash } = useLocation();
  const [introReady, setReady] = useState(() => introSeenThisLoad || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // Liên kết tới một phần trang phải mở nội dung ngay, không phát lại video khóa cuộn.
  const ready = introReady || Boolean(hash);
  const [introPlaying, setIntroPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  /**
   * Kết thúc phần giới thiệu mở đầu và khôi phục khả năng thao tác với trang chủ.
   */
  const finish = useCallback(() => {
    videoRef.current?.pause();
    introSeenThisLoad = true;
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) {
      introSeenThisLoad = true;
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const video = videoRef.current;
    let active = true;
    if (video) void video.play().catch(() => { if (active) finish(); });
    return () => {
      active = false;
      document.body.style.overflow = previousOverflow;
      video?.pause();
    };
  }, [ready, finish]);

  return (
    <main className="home-hero-page">
      <section className="home-opening" aria-label="Giới thiệu DAYORA">
        {ready ? (
          <img className="home-hero-media" src="/hero-last-frame.webp" alt="" />
        ) : (
          <video ref={videoRef} className="home-hero-media" src="/dayora-picnic-intro-optimized.mp4" poster="/hero-last-frame.webp" muted playsInline preload="auto" onPlaying={() => setIntroPlaying(true)} onEnded={finish} onError={finish} aria-label="Video giới thiệu DAYORA" />
        )}
        {(ready || !introPlaying) && <HeroPosterOverlay />}
        {ready ? (
          <div className="home-hero-copy"><div className="home-hero-main">
            <p className="home-hero-eyebrow">Đồ dùng cho chuyến đi trong ngày</p>
            <h1 aria-label="Gói gọn đồ dùng, mở trọn cuộc vui.">
              <StaggeredText text="Gói gọn đồ dùng," />
              <br />
              <StaggeredText text="mở trọn" offset={0.4} />{' '}<span className="home-hero-mark"><StaggeredText text="cuộc vui." offset={0.6} /></span>
            </h1>
            <p>Chọn chuyến đi và số người, DAYORA gợi ý đủ thảm, bình, hộp cho cả nhóm. Muốn tự chọn từng món cũng được.</p>
            <div className="home-hero-actions">
              <Link to="/tao-bo">Tạo bộ cho chuyến đi <span aria-hidden="true">→</span></Link>
              <Link to="/san-pham">Xem tất cả sản phẩm</Link>
            </div>
            <HeroNumbers />
          </div><HeroKitExample /></div>
        ) : (
          <button className="home-hero-skip" type="button" onClick={finish}>Bỏ qua giới thiệu <span aria-hidden="true">→</span></button>
        )}
      </section>
      {ready && <HomeSections />}
    </main>
  );
}
