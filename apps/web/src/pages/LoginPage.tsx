/**
 * Đăng nhập, đăng ký và tiếp nhận kết quả xác thực bên ngoài.
 */

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../lib/auth.tsx';

type FormErrors = { fullName?: string; email?: string; password?: string };

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/+$/, '');

/**
 * Tạo địa chỉ bắt đầu xác thực bên ngoài theo cấu hình môi trường.
 */
function oauthHref(provider: 'google' | 'facebook', next: string) {
  const back = `${window.location.origin}/dang-nhap/callback?next=${encodeURIComponent(next)}`;
  const params = new URLSearchParams({ provider, redirect_to: back });
  return `${SUPABASE_URL}/auth/v1/authorize?${params}`;
}

/**
 * Hiển thị các lựa chọn xác thực bên ngoài đã cấu hình.
 */
function SocialButtons({ next }: { next: string }) {
  if (!SUPABASE_URL) return null;

  const linkClass = 'relative flex min-h-12 items-center justify-center rounded-full border border-ink/30 bg-paper px-12 py-3 text-center font-semibold text-ink hover:bg-leaf focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';
  return (
    <div className="mt-6 space-y-3">
      <a href={oauthHref('google', next)} className={linkClass}>
        <svg aria-hidden="true" focusable="false" viewBox="0 0 48 48" className="absolute left-5 h-5 w-5">
          <path fill="#4285f4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.9 6.1-15z" />
          <path fill="#34a853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20.4 20.4 0 0 0 24 44z" />
          <path fill="#fbbc05" d="M12.6 27.5a12.2 12.2 0 0 1 0-7V15.2H5.8a20.1 20.1 0 0 0 0 17.6z" />
          <path fill="#ea4335" d="M24 12.1c3 0 5.6 1 7.7 3l5.8-5.8A19.3 19.3 0 0 0 24 4 20.4 20.4 0 0 0 5.8 15.2l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4z" />
        </svg>
        Tiếp tục với Google
      </a>
      <a href={oauthHref('facebook', next)} className={linkClass}>
        <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="absolute left-5 h-5 w-5">
          <circle cx="12" cy="12" r="12" fill="#0866ff" />
          <path fill="#fff" d="M16.7 15.5l.5-3.5h-3.4V9.7c0-1 .5-1.9 1.9-1.9h1.6v-3s-1.4-.3-2.7-.3c-2.8 0-4.7 1.7-4.7 4.8V12H6.8v3.5h3.1V24h3.9v-8.5z" />
        </svg>
        Tiếp tục với Facebook
      </a>
      <p aria-hidden="true" className="text-center text-sm text-ink/70">hoặc dùng email</p>
    </div>
  );
}

/**
 * Chỉ chấp nhận đường dẫn nội bộ làm đích điều hướng sau đăng nhập.
 */
function safeNext(value: string | null): string {
  if (
    !value ||
    !value.startsWith('/') ||
    value.startsWith('//') ||
    value.includes('\\') ||
    Array.from(value).some(character => {
      const code = character.charCodeAt(0);
      return code <= 31 || code === 127;
    })
  ) {
    return '/';
  }

  try {
    const url = new URL(value, window.location.origin);
    return url.origin === window.location.origin ? value : '/';
  } catch {
    return '/';
  }
}

/**
 * Tiếp nhận dữ liệu xác thực trả về và hoàn tất phiên đăng nhập của ứng dụng.
 */
export function OAuthCallbackPage() {
  const { oauthLogin } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    return hash.get('access_token') ? '' : hash.get('error_description') || 'Đăng nhập bị hủy hoặc không thành công.';
  });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const token = hash.get('access_token');
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    if (!token) return;
    void oauthLogin(token)
      .then(() => navigate(safeNext(params.get('next')), { replace: true }))
      .catch(() => setError('Đăng nhập không thành công. Vui lòng thử lại.'));
  }, [oauthLogin, navigate, params]);

  return (
    <main className="min-h-[65vh] bg-paper px-4 py-12 text-ink sm:px-6 sm:py-16">
      <section className="mx-auto max-w-md rounded-3xl border border-ink/15 bg-leaf/20 p-6 sm:p-8">
        {error ? <><p role="alert">{error}</p><Link to="/dang-nhap" className="mt-4 inline-block font-semibold underline">Quay lại đăng nhập</Link></>
          : <p role="status">Đang đăng nhập…</p>}
      </section>
    </main>
  );
}

/**
 * Quản lý biểu mẫu đăng nhập hoặc đăng ký cùng thông báo kiểm tra dữ liệu.
 */
export function AuthPage({ register = false }: { register?: boolean }) {
  const { user, loading, login, register: createAccount } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const otherRoute = `${register ? '/dang-nhap' : '/dang-ky'}${params.size ? `?${params}` : ''}`;
  const reason = params.get('reason');
  const reasonMessage = reason === 'cart'
    ? 'Đăng nhập để thêm món vào giỏ hàng.'
    : reason === 'checkout' ? 'Đăng nhập để thanh toán đơn hàng.' : null;
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState('');
  const [sending, setSending] = useState(false);
  // Khóa ngay lập tức, kể cả khi React chưa cập nhật lại trạng thái vô hiệu hóa của nút.
  const submitting = useRef(false);

  /**
   * Kiểm tra biểu mẫu, gọi thao tác xác thực tương ứng và chuyển đến trang tiếp tục hợp lệ.
   */
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const nextErrors: FormErrors = {};
    const normalizedEmail = email.trim();
    if (register && !fullName.trim()) {
      nextErrors.fullName = 'Vui lòng nhập họ và tên.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      nextErrors.email = 'Vui lòng nhập email hợp lệ.';
    }
    if (password.length < 8) {
      nextErrors.password = 'Mật khẩu cần có ít nhất 8 ký tự.';
    }
    setErrors(nextErrors);
    setServerError('');
    if (Object.keys(nextErrors).length) return;

    submitting.current = true;
    setSending(true);
    try {
      if (register) {
        await createAccount(fullName.trim(), normalizedEmail, password);
      } else {
        await login(normalizedEmail, password);
      }
      navigate(next, { replace: true });
    } catch (error: unknown) {
      setServerError(error instanceof Error ? error.message : 'Không thể gửi yêu cầu. Vui lòng thử lại.');
    } finally {
      submitting.current = false;
      setSending(false);
    }
  }

  const inputClass = 'mt-2 min-h-12 w-full rounded-xl border border-ink/30 bg-paper px-4 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink';

  if (!loading && user) {
    return <Navigate to={next} replace />;
  }

  return (
    <main className="min-h-[65vh] bg-paper px-4 py-12 text-ink sm:px-6 sm:py-16">
      <section aria-labelledby="auth-title" className="mx-auto max-w-md rounded-3xl border border-ink/15 bg-leaf/20 p-6 sm:p-8">
        <p className="text-sm font-semibold tracking-widest">DAYORA</p>
        <h1 id="auth-title" className="mt-3 text-3xl font-extrabold">{register ? 'Tạo tài khoản' : 'Đăng nhập'}</h1>
        <p className="mt-3 text-sm">{register ? 'Tạo tài khoản để chuẩn bị cho những chuyến đi cùng DAYORA.' : 'Chào mừng bạn trở lại DAYORA.'}</p>
        {reasonMessage && <p role="status" className="mt-4 rounded-xl border border-ink/15 bg-paper px-4 py-3 text-sm">{reasonMessage}</p>}

        <SocialButtons next={next} />
        <form noValidate onSubmit={submit} aria-busy={sending} className="mt-8 space-y-5">
          <fieldset disabled={sending} className="min-w-0 space-y-5 border-0 p-0">
            <legend className="sr-only">{register ? 'Thông tin đăng ký' : 'Thông tin đăng nhập'}</legend>
          {register && (
            <div>
              <label htmlFor="auth-full-name" className="font-semibold">Họ và tên</label>
              <input id="auth-full-name" name="fullName" type="text" autoComplete="name" required value={fullName} onChange={event => setFullName(event.target.value)} aria-invalid={Boolean(errors.fullName)} aria-describedby={errors.fullName ? 'auth-full-name-error' : undefined} className={inputClass} />
              {errors.fullName && <p id="auth-full-name-error" className="mt-2 text-sm text-berry">{errors.fullName}</p>}
            </div>
          )}
          <div>
            <label htmlFor="auth-email" className="font-semibold">Email</label>
            <input id="auth-email" name="email" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? 'auth-email-error' : undefined} className={inputClass} />
            {errors.email && <p id="auth-email-error" className="mt-2 text-sm text-berry">{errors.email}</p>}
          </div>
          <div>
            <label htmlFor="auth-password" className="font-semibold">Mật khẩu</label>
            <input id="auth-password" name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required minLength={8} value={password} onChange={event => setPassword(event.target.value)} aria-invalid={Boolean(errors.password)} aria-describedby="auth-password-help auth-password-error" className={inputClass} />
            <p id="auth-password-help" className="mt-2 text-sm">Ít nhất 8 ký tự.</p>
            <p id="auth-password-error" className="mt-1 text-sm text-berry">{errors.password}</p>
          </div>
          {serverError && <p role="alert" className="border-l-2 border-berry bg-berry/10 px-4 py-3 text-left text-sm leading-6 text-ink">{serverError}</p>}
          <button type="submit" disabled={sending} className="min-h-12 w-full rounded-full bg-berry px-6 py-3 font-semibold text-paper hover:bg-[#A93A30] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-wait disabled:opacity-60">
            {sending ? 'Đang xử lý…' : register ? 'Tạo tài khoản' : 'Đăng nhập'}
          </button>
          </fieldset>
        </form>

        <p className="mt-6 text-sm">
          {register ? 'Đã có tài khoản? ' : 'Chưa có tài khoản? '}
          <Link to={otherRoute} className="rounded font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
            {register ? 'Đăng nhập' : 'Đăng ký'}
          </Link>
        </p>
      </section>
    </main>
  );
}

/**
 * Hiển thị trang xác thực ở chế độ đăng nhập.
 */
export default function LoginPage() {
  return <AuthPage />;
}
