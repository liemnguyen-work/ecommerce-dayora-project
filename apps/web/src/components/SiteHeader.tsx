/**
 * Thanh điều hướng chung, giỏ hàng và bảng menu trên thiết bị nhỏ.
 */

import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useReducedMotion } from 'motion/react';
import { useAuth } from '../lib/auth.tsx';
import { getCart } from '../lib/cart';
import './SiteHeader.css';

const navigation = [
  { label: 'Trang chủ', href: '/' },
  { label: 'Sản phẩm', href: '/san-pham' },
  { label: 'Tạo bộ', href: '/tao-bo' },
  { label: 'Về chúng tôi', href: '/ve-chung-toi' },
];
const menuNavigation = [
  ...navigation.slice(0, 3),
  { label: 'Ba chuyến đi', href: '/#trips-title' },
  { label: 'Giỏ hàng', href: '/gio-hang' },
  { label: 'Tài khoản', href: '/tai-khoan' },
  navigation[3],
];

/**
 * Hiển thị điều hướng theo phiên đăng nhập, theo dõi giỏ và quản lý đóng/mở menu.
 */
export default function SiteHeader() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const pendingHref = useRef<string | null>(null);
  const navigationFrame = useRef(0);
  const accountHref = user ? '/tai-khoan' : '/dang-nhap';
  const accountLabel = loading ? 'Đang tải…' : user ? 'Tài khoản' : 'Đăng nhập';
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [scrolled, setScrolled] = useState(() => window.scrollY > 16);
  const [cartCount, setCartCount] = useState(0);
  const { pathname } = useLocation();
  const reduced = useReducedMotion();
  const drawer = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const overlay = pathname === '/' && !scrolled;

  useEffect(() => {
    let active = true;
    let request = 0;
    /**
     * Đọc lại giỏ khi phiên đăng nhập hoặc sự kiện thay đổi giỏ yêu cầu cập nhật.
     */
    function refreshCart() {
      const current = ++request;
      if (!user) return;
      void getCart().then(cart => {
        if (active && request === current) setCartCount(cart.items.reduce((sum, item) => sum + item.quantity, 0));
      }).catch(() => {
        if (active && request === current) setCartCount(0);
      });
    }
    refreshCart();
    window.addEventListener('cart:changed', refreshCart);
    return () => { active = false; window.removeEventListener('cart:changed', refreshCart); };
  }, [user, pathname]);

  useEffect(() => {
    let frame = 0;
    /**
     * Đồng bộ kiểu hiển thị thanh đầu trang với vị trí cuộn.
     */
    const update = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(() => setScrolled(window.scrollY > 16)); };
    update(); window.addEventListener('scroll', update, { passive: true });
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', update); };
  }, [pathname]);

  useEffect(() => {
    const dialog = drawer.current;
    if (!dialog) return;
    if (open && !dialog.open) { dialog.showModal(); closeButton.current?.focus({ preventScroll: true }); }
    if (!open && dialog.open) dialog.close();
    if (!open) return;
    // Khóa cuộn tại phần tử gốc để giữ nguyên cơ chế khóa cuộn riêng của video mở đầu.
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = 'hidden';
    return () => { root.style.overflow = previousOverflow; };
  }, [open]);

  useEffect(() => { if (drawer.current?.open) drawer.current.close(); }, [pathname]);
  useEffect(() => () => { window.clearTimeout(closeTimer.current); cancelAnimationFrame(navigationFrame.current); }, []);

  /**
   * Đóng bảng menu sau thao tác điều hướng hoặc yêu cầu đóng của người dùng.
   */
  function closeMenu() {
    if (closing) return;
    setClosing(true);
    closeTimer.current = window.setTimeout(() => { setOpen(false); setClosing(false); }, reduced ? 0 : 180);
  }

  /** Đóng dialog và trả focus trước khi chuyển trang để trình duyệt không kéo ngược lên nút menu. */
  function followMenu(event: MouseEvent<HTMLAnchorElement>, href: string) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (closing) return;
    pendingHref.current = href;
    closeMenu();
  }

  return <header className={'site-header' + (pathname === '/' ? ' site-header--home' : '') + (overlay ? ' site-header--overlay' : '')}>
    <div className="site-header__inner">
      <Link to="/" aria-label="DAYORA - Trang chủ" className="site-header__brand"><img src="/brand/logo-badge-480.png" alt="" /></Link>
      <nav aria-label="Điều hướng chính" className="site-header__nav">
        {navigation.map(item => <NavLink key={item.href} to={item.href} end={item.href === '/'} className={({ isActive }) => isActive ? 'is-active' : ''}>{item.label}</NavLink>)}
        {user?.role === 'ADMIN' && <NavLink to="/admin" className={({ isActive }) => isActive ? 'is-active' : ''}>Quản trị</NavLink>}
      </nav>
      <div className="site-header__actions">
        {loading ? <span aria-busy="true" className="site-header__account">Đang tải…</span> : <Link to={accountHref} aria-label={accountLabel} className="site-header__account"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/></svg><span>{accountLabel}</span></Link>}
        <Link to="/gio-hang" aria-label={user && cartCount > 0 ? 'Giỏ hàng, ' + cartCount + ' món' : 'Giỏ hàng'} className="site-header__cart site-header__round"><svg aria-hidden="true" width="25" height="25" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M6 7h12l1 14H5L6 7Z"/><path d="M9 8V5a3 3 0 0 1 6 0v3"/></svg>{user && cartCount > 0 && <span aria-hidden="true" className="site-header__cart-count">{cartCount}</span>}</Link>
        <Link to="/tao-bo" className="site-header__kit">Tạo bộ ngay</Link>
        <button type="button" aria-label="Mở menu" aria-expanded={open} aria-controls="site-menu" onClick={() => { setClosing(false); setOpen(true); }} className="site-header__menu site-header__round"><svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 9h22M3 19h22"/></svg></button>
      </div>
    </div>
    <dialog ref={drawer} id="site-menu" aria-label="Menu điều hướng" className="site-menu" data-closing={closing}
      onClose={() => {
        window.clearTimeout(closeTimer.current); setOpen(false); setClosing(false);
        const href = pendingHref.current; pendingHref.current = null;
        if (href) navigationFrame.current = requestAnimationFrame(() => navigate(href));
      }}
      onCancel={event => { event.preventDefault(); closeMenu(); }}
      onKeyDown={event => {
        if (event.key !== 'Tab') return;
        const controls = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex="0"]')).filter(node => node.getClientRects().length > 0);
        const first = controls[0], last = controls.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }}
      onClick={event => { if (event.target !== event.currentTarget) return; const rect=event.currentTarget.getBoundingClientRect(); if(event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) closeMenu(); }}>
      <div className="site-menu__head"><Link to="/" onClick={event => followMenu(event, '/')} aria-label="DAYORA - Trang chủ"><img src="/brand/logo-badge-480.png" alt="" /></Link><button type="button" aria-label="Đóng menu" onClick={closeMenu} ref={closeButton}><svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 16 16M22 6 6 22"/></svg></button></div>
      <nav aria-label="Điều hướng mở rộng" className="site-menu__links">{menuNavigation.map(item => <Link key={item.href} to={item.href === '/tai-khoan' ? accountHref : item.href} onClick={event => followMenu(event, item.href === '/tai-khoan' ? accountHref : item.href)}>{item.label}<span aria-hidden="true">→</span></Link>)}{user?.role === 'ADMIN' && <Link to="/admin" onClick={event => followMenu(event, '/admin')}>Quản trị<span aria-hidden="true">→</span></Link>}</nav>
      <div className="site-menu__foot">{loading ? <span aria-busy="true">Đang tải…</span> : <Link to={accountHref} onClick={event => followMenu(event, accountHref)}>{accountLabel}</Link>}<p>Gói gọn đồ dùng, mở trọn cuộc vui. Đồ dùng cho chuyến đi trong ngày.</p></div>
    </dialog>
  </header>;
}
