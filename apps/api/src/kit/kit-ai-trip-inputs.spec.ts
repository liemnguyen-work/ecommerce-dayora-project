/** Kiểm tra cách khôi phục số người và ngân sách khi Gemini bỏ sót, trả sai hoặc chưa hiểu yêu cầu chỉnh sửa. */

import 'reflect-metadata';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KitAiService } from './kit-ai.service';
import type { PrismaService } from '../prisma/prisma.service';
const current = { scenario: 'PICNIC' as const, people: 4, budget: 800000, owned: [{ useType: 'drink_personal', quantity: 2 }] };
/** Tạo phản hồi có thể thiếu trường hoặc mang giá trị khác lời khách để kiểm tra bước đối chiếu. */
const model = (data: unknown) => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(data) }] } }] }));

describe('AI literal-field regression with omitted and incorrect provider fields', () => {
  let service: KitAiService;
  let fetchMock: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    vi.stubEnv('GEMINI_API_KEY', 'test-only');
    fetchMock = vi.fn().mockImplementation(async () => model({ people: null, budget: null, note: 'Đã cập nhật 3 người và 600k.' }));
    vi.stubGlobal('fetch', fetchMock);
    service = new KitAiService({ ruleSet: { findFirst: vi.fn().mockResolvedValue({ rules: [{ scenario: 'PICNIC', useType: 'drink_personal', mode: 'personal', perPerson: 1 }] }) } } as unknown as PrismaService);
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });
  it.each(['3 người, đi núi, 600k', '3 người đi picnic, ngân sách 600000 đồng'])('recovers both fields for %s', async text => {
    expect(await service.parse(text, current)).toMatchObject({ people: 3, budget: 600000, owned: current.owned });
  });
  it('handles omitted fields, not only nulls', async () => {
    fetchMock.mockImplementation(async () => model({ note: '' }));
    expect(await service.parse('3 người, 600k', current)).toMatchObject({ people: 3, budget: 600000 });
  });
  it('corrects valid but wrong model values without trusting its note', async () => {
    fetchMock.mockImplementation(async () => model({ people: 2, budget: 900000, note: '3 người 600k' }));
    expect(await service.parse('3 người 600k', current)).toMatchObject({ people: 3, budget: 600000 });
  });
  it('preserves context on unrelated follow-ups despite model nulls', async () => {
    expect(await service.parse('Đổi bình nước', current)).toMatchObject({ people: 4, budget: 800000, owned: current.owned });
  });
  it('applies relative changes exactly once against customer context', async () => {
    fetchMock.mockImplementation(async () => model({ people: 5, budget: 700000, note: '' }));
    expect(await service.parse('thêm 1 người, giảm ngân sách 100k', current)).toMatchObject({ people: 5, budget: 700000 });
  });
  it('allows explicitly clearing fields', async () => {
    fetchMock.mockImplementation(async () => model({ people: 4, budget: 800000, note: '' }));
    expect(await service.parse('chưa chốt số người, bỏ ngân sách', current)).toMatchObject({ people: null, budget: null });
  });
  it.each([0, 9])('rejects explicit out-of-range %s even if the model guesses a valid default', async people => {
    fetchMock.mockImplementation(async () => model({ people: 2, note: '' }));
    await expect(service.parse(people + ' người', current)).rejects.toMatchObject({ response: { code: 'AI_PEOPLE_OUT_OF_RANGE' } });
  });
  it('keeps legacy text-only fields and owned normalization', async () => {
    fetchMock.mockImplementation(async () => model({ scenario: 'PICNIC', people: null, budget: null, owned: [], note: '' }));
    expect(await service.parse('3 người 600k')).toMatchObject({ scenario: 'PICNIC', people: 3, budget: 600000, owned: [] });
  });
  it('does not turn an upstream failure into an invented successful parse', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 429 }));
    await expect(service.parse('3 người 600k', current)).rejects.toMatchObject({ status: 503 });
  });
});
