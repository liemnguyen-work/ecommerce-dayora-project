/**
 * Khai báo các tuyến giao diện và xử lý tiêu đề, vị trí cuộn khi điều hướng.
 */


import { lazy, Suspense, useEffect } from 'react';
const AccountPage = lazy(() => import('./pages/AccountPage'));
import { Link, matchPath, Route, Routes, useLocation } from 'react-router-dom';
import SiteHeader from './components/SiteHeader';
import SiteFooter from './components/SiteFooter';
import BackToTop from './components/BackToTop';
import LoginPage, { OAuthCallbackPage } from './pages/LoginPage';
import PrivacyPage from './pages/PrivacyPage';
import RegisterPage from './pages/RegisterPage';
import HomePage from './pages/HomePage';
const PromotionPage = lazy(() => import('./pages/PromotionPage'));
const CatalogPage = lazy(() => import('./pages/CatalogPage'));
const AdminPage = lazy(() => import('./pages/AdminPage'));
const ProductPage = lazy(() => import('./pages/ProductPage'));
import AboutPage from './pages/AboutPage';
const CartPage = lazy(() => import('./pages/CartPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const OrderPage = lazy(() => import('./pages/OrderPage'));
import PaymentResultPage from './pages/PaymentResultPage';
const KitBuilderPage = lazy(() => import('./pages/KitBuilderPage'));
import './motion.css';
import './storefront-interactions.css';

const pageTitles = [
  { path: '/', title: 'DAYORA - Gói gọn đồ dùng, mở trọn cuộc vui' },
  { path: '/uu-dai/:id', title: 'Chi tiết ưu đãi - DAYORA' },
  { path: '/san-pham', title: 'Sản phẩm - DAYORA' },
  { path: '/san-pham/:slug', title: 'Sản phẩm - DAYORA' },
  { path: '/dang-nhap', title: 'Đăng nhập - DAYORA' },
  { path: '/dang-nhap/callback', title: 'Đăng nhập - DAYORA' },
  { path: '/dang-ky', title: 'Đăng ký - DAYORA' },
  { path: '/chinh-sach-bao-mat', title: 'Chính sách bảo mật - DAYORA' },
  { path: '/ve-chung-toi', title: 'Về chúng tôi - DAYORA' },
  { path: '/about', title: 'Về chúng tôi - DAYORA' },
  { path: '/tao-bo', title: 'Tạo bộ - DAYORA' },
  { path: '/gio-hang', title: 'Giỏ hàng - DAYORA' },
  { path: '/thanh-toan', title: 'Thanh toán - DAYORA' },
  { path: '/thanh-toan/ket-qua', title: 'Kết quả thanh toán - DAYORA' },
  { path: '/don-hang/:id', title: 'Đơn hàng - DAYORA' },
  { path: '/tai-khoan', title: 'Tài khoản - DAYORA' },
  { path: '/admin', title: 'Quản trị - DAYORA' },
];

/**
 * Đồng bộ tiêu đề thẻ trình duyệt với đường dẫn hiện tại.
 */
function PageTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = pageTitles.find(({ path }) => matchPath({ path, end: true }, pathname))?.title ?? 'Không tìm thấy trang - DAYORA';
  }, [pathname]);
  return null;
}

/**
 * Đưa trang về đầu hoặc tới phần được chỉ định khi người dùng chuyển tuyến.
 */
function ScrollOnNavigation() {
  const { pathname, hash, key } = useLocation();
  const anchorNavigation = hash ? key : undefined;

  useEffect(() => {
    if (!hash) { window.scrollTo({ top: 0, behavior: 'instant' }); return; }
    let id: string;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    let frame = 0;
    let cancelled = false;
    let scheduled = false;
    const observer = new MutationObserver(findTarget);

    // Chờ danh mục/sản phẩm phía trên tải xong để anchor không đổi vị trí sau khi cuộn.
    function findTarget() {
      const target = document.getElementById(id);
      if (!target || target.closest('[data-anchor-ready="false"]') || scheduled) return;
      scheduled = true;
      void document.fonts.ready.then(() => {
        if (cancelled) return;
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            if (cancelled) return;
            target.scrollIntoView({ behavior: 'instant', block: 'start' });
            observer.disconnect();
          });
        });
      });
    }
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-anchor-ready'] });
    findTarget();
    return () => { cancelled = true; observer.disconnect(); cancelAnimationFrame(frame); };
  }, [pathname, hash, anchorNavigation]);
  return null;
}

/**
 * Ghép bố cục dùng chung với các tuyến khách hàng và quản trị.
 */
export default function App() {
  return (
    <>
      <ScrollOnNavigation />
      <PageTitle />
      <SiteHeader />
      <Suspense fallback={<main role="status">{'\u0110ang t\u1ea3i...'}</main>}>
      <Routes>
<Route path="/" element={<HomePage />} />
        <Route path="/uu-dai/:id" element={<PromotionPage />} />
        <Route path="/san-pham" element={<CatalogPage />} />
        <Route path="/san-pham/:slug" element={<ProductPage />} />
        <Route path="/dang-nhap" element={<LoginPage />} />
        <Route path="/dang-nhap/callback" element={<OAuthCallbackPage />} />
        <Route path="/chinh-sach-bao-mat" element={<PrivacyPage />} />
        <Route path="/dang-ky" element={<RegisterPage />} />
        <Route path="/ve-chung-toi" element={<AboutPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/tao-bo" element={<KitBuilderPage />} />
        <Route path="/gio-hang" element={<CartPage />} />
        <Route path="/thanh-toan" element={<CheckoutPage />} />
        <Route path="/thanh-toan/ket-qua" element={<PaymentResultPage />} />
        <Route path="/don-hang/:id" element={<OrderPage />} />
        <Route path="/tai-khoan" element={<AccountPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<main className="p-8"><h1>404 - Không tìm thấy trang</h1><Link className="cart-button cart-button-primary" to="/">Về trang chủ</Link></main>} />
      </Routes>
      </Suspense>
      <SiteFooter />
      <BackToTop />
    </>
  );
}
