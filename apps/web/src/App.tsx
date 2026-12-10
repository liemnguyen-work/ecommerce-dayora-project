
import { lazy, Suspense, useEffect } from 'react';
const AccountPage = lazy(() => import('./pages/AccountPage'));
import { Route, Routes, useLocation } from 'react-router-dom';
import SiteHeader from './components/SiteHeader';
import SiteFooter from './components/SiteFooter';
import LoginPage, { OAuthCallbackPage } from './pages/LoginPage';
import PrivacyPage from './pages/PrivacyPage';
import RegisterPage from './pages/RegisterPage';
import HomePage from './pages/HomePage';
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

function ScrollOnNavigation() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }

    let id: string;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      return;
    }

    let frame = 0;
    let attempts = 0;
    const findTarget = () => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView();
      } else if (++attempts < 30) {
        frame = requestAnimationFrame(findTarget);
      }
    };
    frame = requestAnimationFrame(findTarget);
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash]);

  return null;
}

export default function App() {
  return (
    <>
      <ScrollOnNavigation />
      <SiteHeader />
      <Suspense fallback={<main role="status">{'\u0110ang t\u1ea3i...'}</main>}>
      <Routes>
<Route path="/" element={<HomePage />} />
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
        <Route path="*" element={<main className="p-8"><h1>404 - Không tìm thấy trang</h1></main>} />
      </Routes>
      </Suspense>
      <SiteFooter />
    </>
  );
}
