import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth.tsx';
import { getCart } from '../lib/cart';

const navigation = [
  { label: 'Trang chủ', href: '/' },
  { label: 'Sản phẩm', href: '/san-pham' },
  { label: 'Tạo bộ', href: '/tao-bo' },
  { label: 'Về chúng tôi', href: '/ve-chung-toi' },
];

export default function SiteHeader() {
  const { user, loading } = useAuth();
  const accountHref = user ? '/tai-khoan' : '/dang-nhap';
  const accountLabel = loading ? 'Đang tải…' : user ? 'Tài khoản' : 'Đăng nhập';
  const [open, setOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const { pathname } = useLocation();
  const drawer = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let active = true;
    let request = 0;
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
    const dialog = drawer.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <header className="site-header sticky top-0 z-40 border-b border-ink/10 bg-paper text-ink shadow-sm">
      <div className="mx-auto flex min-h-18 max-w-[1440px] items-center gap-2 px-4 sm:px-6 lg:gap-6 lg:px-10">
        <Link to="/" aria-label="DAYORA — Trang chủ" className="flex shrink-0 items-center gap-2 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ink">
          <img src="/brand/logo-badge-128.png" alt="" className="h-10 w-10 object-contain sm:h-12 sm:w-12" />
          <span className="text-base font-extrabold tracking-[0.05em]">DAYORA</span>
        </Link>
        <nav aria-label="Điều hướng chính" className="mx-auto hidden items-center gap-0.5 md:flex lg:gap-2">
          {navigation.map(item => <NavLink key={item.href} to={item.href} end={item.href === '/'} className={({ isActive }) => `whitespace-nowrap rounded-full px-2 py-2 text-xs font-semibold transition-colors hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:px-3 lg:text-sm ${isActive && !item.href.includes('#') ? 'bg-leaf' : ''}`}>{item.label}</NavLink>)}
          {user?.role === 'ADMIN' && <NavLink to="/admin" className={({ isActive }) => `whitespace-nowrap rounded-full px-2 py-2 text-xs font-semibold hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:px-3 lg:text-sm ${isActive ? 'bg-leaf' : ''}`}>Quản trị</NavLink>}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-1 md:ml-0 lg:gap-2">
          <Link to="/gio-hang" aria-label={user && cartCount > 0 ? `Giỏ hàng, ${cartCount} món` : 'Giỏ hàng'} className="flex min-h-11 items-center gap-1.5 rounded-full px-2 text-xs font-semibold hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:px-3 lg:text-sm">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 4h2l2 11h10l3-8H6"/><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/></svg>{user && cartCount > 0 && <span aria-hidden="true" className="grid min-h-5 min-w-5 place-items-center rounded-full bg-berry px-1 text-xs text-white">{cartCount}</span>}<span className="hidden lg:inline">Giỏ hàng</span>
          </Link>
          <Link to="/tao-bo" className="hidden min-h-11 items-center whitespace-nowrap rounded-full bg-berry px-3 text-xs font-semibold text-white hover:bg-[#A93A30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink md:flex lg:px-4 lg:text-sm">Tạo bộ ngay</Link>
          {loading ? (
            <span aria-busy="true" className="flex min-h-11 items-center rounded-full px-2 text-xs font-semibold lg:px-3 lg:text-sm">Đang tải…</span>
          ) : <Link to={accountHref} aria-label={accountLabel} className="flex min-h-11 items-center gap-1.5 rounded-full px-2 text-xs font-semibold hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:px-3 lg:text-sm">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3-6 7-6s7 2 7 6"/></svg><span className="hidden lg:inline">{accountLabel}</span>
          </Link>}

          <button type="button" aria-label="Mở menu" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(true)} className="grid min-h-11 min-w-11 place-items-center rounded-full border border-ink/20 hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink md:hidden">
            <span aria-hidden="true" className="text-xl leading-none">☰</span>
          </button>
        </div>
      </div>
      <dialog ref={drawer} id="site-menu" aria-label="Menu điều hướng" onClose={() => setOpen(false)} onClick={event => { if (event.target === event.currentTarget) setOpen(false); }} className="m-0 ml-auto h-full max-h-none w-80 max-w-[85vw] border-0 bg-paper p-6 text-ink shadow-xl backdrop:bg-ink/50">
        <div className="flex items-center justify-between">
          <strong className="text-lg">Khám phá DAYORA</strong>
          <button type="button" aria-label="Đóng menu" onClick={() => setOpen(false)} className="min-h-11 min-w-11 rounded-full border border-ink/20 text-xl hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">×</button>
        </div>
        <nav aria-label="Điều hướng di động" className="mt-6 flex flex-col gap-1 border-t border-ink/10 pt-4">
          {navigation.map(item => <Link key={item.href} to={item.href} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-semibold hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">{item.label}</Link>)}
          {user?.role === 'ADMIN' && <Link to="/admin" onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-semibold hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Quản trị</Link>}
          <Link to="/tao-bo" onClick={() => setOpen(false)} className="mt-2 rounded-full bg-berry px-4 py-3 text-center font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Tạo bộ ngay</Link>
          <Link to="/gio-hang" onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-semibold hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">Giỏ hàng</Link>
          {loading ? (
            <span aria-busy="true" className="rounded-xl px-3 py-3 font-semibold">Đang tải…</span>
          ) : <Link to={accountHref} onClick={() => setOpen(false)} className="rounded-xl px-3 py-3 font-semibold hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">{accountLabel}</Link>}
        </nav>
      </dialog>
    </header>
  );
}
