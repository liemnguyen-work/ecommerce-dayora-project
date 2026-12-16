/**
 * Lớp gọi API dùng chung, gửi cookie phiên và chuẩn hóa lỗi kết nối.
 */

export const API_BASE = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '/api' : 'http://localhost:3000/api');

/**
 * Ghép địa chỉ API theo môi trường, gửi yêu cầu kèm cookie và chuyển phản hồi lỗi thành lỗi có
 * thể hiển thị.
 */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  let response: Response;
  try {
    response = await fetch(API_BASE + path, { ...init, headers, credentials: 'include' });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw Object.assign(new Error('Không thể kết nối. Vui lòng thử lại.'), { status: 0 });
  }

  if (!response.ok) {
    const body: { message?: string | string[] } = await response.json().catch(() => ({}));
    const message = Array.isArray(body.message) ? body.message.join('. ') : body.message;
    throw Object.assign(new Error(message ?? `Lỗi ${response.status}`), { body, status: response.status });
  }

  return response.json() as Promise<T>;
}
