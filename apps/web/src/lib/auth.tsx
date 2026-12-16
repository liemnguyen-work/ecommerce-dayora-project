/**
 * Ngữ cảnh xác thực dùng chung và đồng bộ tài khoản với cookie phiên ở máy chủ.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { api } from './api.ts';

export type User = {
  id: string;
  email: string;
  fullName: string;
  phone?: string | null;
  role: 'CUSTOMER' | 'ADMIN';
};

type AuthContextValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  oauthLogin: (accessToken: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Cung cấp người dùng hiện tại cùng các thao tác xác thực cho toàn bộ giao diện.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const version = useRef(0);

  useEffect(() => {
    let active = true;
    const current = ++version.current;
    void api<User>('/auth/me')
      .then((value) => {
        if (active && version.current === current) setUser(value);
      })
      .catch(() => {
        if (active && version.current === current) setUser(null);
      })
      .finally(() => {
        if (active && version.current === current) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  /**
   * Gửi thông tin đăng nhập và chỉ nhận kết quả nếu phiên yêu cầu vẫn còn hiệu lực.
   */
  const login = useCallback(async (email: string, password: string) => {
    const current = ++version.current;
    try {
      const value = await api<User>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      if (version.current === current) setUser(value);
    } finally {
      if (version.current === current) setLoading(false);
    }
  }, []);

  /**
   * Đổi dữ liệu đăng nhập bên ngoài thành phiên tài khoản của hệ thống.
   */
  const oauthLogin = useCallback(async (accessToken: string) => {
    const current = ++version.current;
    try {
      const value = await api<User>('/auth/oauth', {
        method: 'POST',
        body: JSON.stringify({ accessToken }),
      });
      if (version.current === current) setUser(value);
    } finally {
      if (version.current === current) setLoading(false);
    }
  }, []);

  /**
   * Gửi biểu mẫu đăng ký rồi cập nhật thông tin tài khoản theo kết quả máy chủ.
   */
  const register = useCallback(async (fullName: string, email: string, password: string) => {
    await api<User>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ fullName, email, password }),
    });
    try {
      await login(email, password);
    } catch {
      throw new Error('Đã tạo tài khoản nhưng chưa đăng nhập được. Hãy thử đăng nhập lại.');
    }
  }, [login]);

  /**
   * Kết thúc phiên và vô hiệu hóa các yêu cầu tải người dùng cũ tại giao diện.
   */
  const logout = useCallback(async () => {
    const current = ++version.current;
    try {
      await api<{ message: string }>('/auth/logout', { method: 'POST' });
      if (version.current === current) setUser(null);
    } finally {
      if (version.current === current) setLoading(false);
    }
  }, []);

  /**
   * Đọc lại tài khoản hiện tại và tránh khôi phục phiên từ phản hồi đã lỗi thời.
   */
  const refreshUser = useCallback(async () => {
    const current = version.current;
    const value = await api<User>('/auth/me');
    // Không khôi phục phiên cũ nếu đã đăng xuất hoặc đổi tài khoản khi đang tải.
    setUser(existing => current === version.current && existing?.id === value.id ? value : existing);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, oauthLogin, register, logout, refreshUser }),
    [user, loading, login, oauthLogin, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Hook dùng chung với bộ cung cấp ngữ cảnh để giữ xử lý xác thực trong một tệp.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === null) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
}
