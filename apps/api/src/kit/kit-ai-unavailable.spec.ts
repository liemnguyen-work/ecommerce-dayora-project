/** Kiểm tra phản hồi 503 khi thiếu khóa, Gemini quá tải hoặc quá thời gian chờ gửi và nhận dữ liệu. */

import 'reflect-metadata';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KitAiService } from './kit-ai.service';
import type { PrismaService } from '../prisma/prisma.service';

/** Dùng quy tắc giả lập ổn định để tách lỗi kết nối Gemini khỏi lỗi đọc cơ sở dữ liệu. */
const service = () => new KitAiService({ ruleSet: { findFirst: vi.fn().mockResolvedValue({ rules: [{ useType: 'drink' }] }) } } as unknown as PrismaService);
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('Gemini unavailable handling', () => {
  it('returns a clear 503 without calling Gemini when the key is absent', async () => {
    vi.stubEnv('GEMINI_API_KEY', '  ');
    const fetchMock = vi.fn(); vi.stubGlobal('fetch', fetchMock);
    await expect(service().parse('valid text')).rejects.toMatchObject({ status: 503, message: 'T\u00ednh n\u0103ng AI ch\u01b0a \u0111\u01b0\u1ee3c c\u1ea5u h\u00ecnh' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it.each(['network', '429', '500'])('returns busy 503 for %s', async (reason) => {
    vi.stubEnv('GEMINI_API_KEY', 'fake-key');
    const fetchMock = reason === 'network' ? vi.fn().mockRejectedValue(new Error('network')) : vi.fn().mockResolvedValue(new Response('', { status: Number(reason) }));
    vi.stubGlobal('fetch', fetchMock);
    await expect(service().parse('valid text')).rejects.toMatchObject({ status: 503, message: 'AI \u0111ang b\u1eadn, h\u00e3y th\u1eed l\u1ea1i ho\u1eb7c d\u00f9ng form b\u00ean d\u01b0\u1edbi' });
  });
  it('requests a 10 second signal and returns 503 when it aborts', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'fake-key');
    const controller = new AbortController();
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(controller.signal);
    const fetchMock = vi.fn().mockImplementation((_url: string, options: RequestInit) => new Promise((_resolve, reject) => {
      options.signal?.addEventListener('abort', () => reject(Object.assign(new Error('abort'), { name: 'AbortError' })));
    }));
    vi.stubGlobal('fetch', fetchMock);
    const pending = service().parse('valid text');
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(timeout).toHaveBeenCalledWith(10000);
    const checked = expect(pending).rejects.toMatchObject({ status: 503 });
    controller.abort();
    await checked;
  });
  it('returns 503 if the response body times out', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'fake-key');
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: vi.fn().mockRejectedValue(Object.assign(new Error('abort'), { name: 'AbortError' })) }));
    await expect(service().parse('valid text')).rejects.toMatchObject({ status: 503 });
  });
});
