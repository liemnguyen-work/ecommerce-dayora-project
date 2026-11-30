export const API_BASE = import.meta.env.VITE_API_URL ?? (import.meta.env.PROD ? '/api' : 'http://localhost:3000/api');

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(API_BASE + path, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!response.ok) {
    const body: { message?: string | string[] } = await response.json().catch(() => ({}));
    const message = Array.isArray(body.message) ? body.message.join('. ') : body.message;
    throw Object.assign(new Error(message ?? `Lỗi ${response.status}`), { body });
  }

  return response.json() as Promise<T>;
}
