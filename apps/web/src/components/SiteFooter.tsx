/**
 * Chân trang dùng chung với liên kết điều hướng và chính sách.
 */

import { Link } from 'react-router-dom';
import './SiteFooter.css';

/**
 * Hiển thị thông tin và các liên kết chung ở cuối trang.
 */
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner footer-grid">
        <div className="site-footer__brand">
          <Link to="/" className="site-footer__logo" aria-label="DAYORA — Trang chủ">
            <img src="/brand/logo-badge-480.png" alt="" /><span>DAYORA</span>
          </Link>
          <p className="site-footer__slogan">Đồ dùng cho chuyến đi trong ngày.</p>
          <p className="site-footer__description">Gói gọn đồ dùng, mở trọn cuộc vui.</p>
        </div>
        <div className="site-footer__navigation">
          <nav aria-label="Mua sắm">
            <h2>Mua sắm</h2>
            <ul>
              <li><Link to="/san-pham">Tất cả sản phẩm</Link></li>
              <li><Link to="/san-pham?category=TM">Thảm picnic</Link></li>
              <li><Link to="/san-pham?category=BL">Bình nước và ly</Link></li>
              <li><Link to="/san-pham?category=GN">Túi giữ nhiệt</Link></li>
            </ul>
          </nav>
          <nav aria-label="Chuyến đi">
            <h2>Chuyến đi</h2>
            <ul>
              <li><Link to="/tao-bo?scenario=PICNIC">Picnic ăn nhẹ</Link></li>
              <li><Link to="/tao-bo?scenario=DATE">Hẹn hò buổi chiều</Link></li>
              <li><Link to="/tao-bo?scenario=BEACH">Đi biển trong ngày</Link></li>
            </ul>
          </nav>
          <nav aria-label="Tài khoản">
            <h2>Tài khoản</h2>
            <ul>
              <li><Link to="/dang-nhap">Đăng nhập</Link></li>
              <li><Link to="/dang-ky">Tạo tài khoản</Link></li>
              <li><Link to="/ve-chung-toi">Về chúng tôi</Link></li>
              <li><a href={`${import.meta.env.BASE_URL}privacy-policy/index.html`}>Quyền riêng tư</a></li>
              <li><a href={`${import.meta.env.BASE_URL}data-deletion/index.html`}>Yêu cầu xóa dữ liệu</a></li>
            </ul>
          </nav>
        </div>
      </div>
      <div className="site-footer__bottom">
        <span>© {new Date().getFullYear()} DAYORA. Đồ án môn học.</span><span>Ảnh trên trang trích từ phim giới thiệu DAYORA.</span>
      </div>
    </footer>
  );
}
