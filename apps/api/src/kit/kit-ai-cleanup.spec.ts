/** Kiểm tra cách làm sạch ghi chú của Gemini, bỏ trường thừa và từ chối số lượng không hợp lệ. */

import 'reflect-metadata';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KitAiService } from './kit-ai.service';
import type { PrismaService } from '../prisma/prisma.service';

/** Đóng gói dữ liệu thử theo cấu trúc phản hồi lồng nhau của Gemini. */
const reply = (payload: unknown) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }] }), { status: 200 });
/** Giả lập phản hồi AI và danh sách công dụng đã phát hành để kiểm tra bước lọc đầu ra. */
const setup = (data: unknown, types = ['drink']) => {
  vi.stubEnv('GEMINI_API_KEY', 'test-key');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(data)));
  return new KitAiService({ ruleSet: { findFirst: vi.fn().mockResolvedValue({ rules: types.map((useType) => ({ useType })) }) } } as unknown as PrismaService);
};
const base = { scenario: 'PICNIC', people: 4, budget: 800000, owned: [], note: 'test' };
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe('Kit AI output cleanup', () => {
  it('removes tags and control characters and truncates to 200', async () => {
    const service = setup({ ...base, note: '<script>alert(1)</script>\u0000\u007f' + 'a'.repeat(220) });
    const result = await service.parse('valid text');
    expect(result.note).toHaveLength(200);
    expect(result.note.startsWith('alert(1)  ')).toBe(true);
    expect(result.note).not.toMatch(/[\x00-\x1f\x7f<>]/);
  });
  it('uses the published types and excludes extra fields', async () => {
    const service = setup({ ...base, owned: [{ useType: 'drink', quantity: 2, price: 1 }, { useType: 'speaker', quantity: 1 }], extra: 'untrusted' });
    const result = await service.parse('valid text');
    expect(result.owned).toEqual([{ useType: 'drink', quantity: 2 }]);
    expect(result).not.toHaveProperty('extra');
  });
  it('rejects invalid quantity from a known type', async () => {
    const service = setup({ ...base, owned: [{ useType: 'drink', quantity: -1 }] });
    await expect(service.parse('valid text')).rejects.toMatchObject({ status: 422 });
  });
});
