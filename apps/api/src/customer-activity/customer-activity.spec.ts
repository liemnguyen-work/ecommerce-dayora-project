/** Kiểm tra lưu lượt hỏi AI của khách vãng lai và thành viên, kể cả khi AI lỗi hoặc phiên đã hết hạn. */

import 'reflect-metadata';
import { Body, Controller, Post, ServiceUnavailableException, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { CustomerActivityModule } from './customer-activity.module.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from '../auth/auth.service.js';

@Controller('kits')
class FakeAiController {
  /** Giả lập kết quả phân tích hoặc lỗi dịch vụ để đối chiếu trạng thái và nội dung được lưu. */
  @Post('ai-parse') parse(@Body() body: { text: string }) {
    if (body.text === 'fail') throw new ServiceUnavailableException('PRIVATE_GEMINI_ERROR');
    return { scenario: 'PICNIC', people: 3, budget: 600000, owned: [], note: 'Đã hiểu' };
  }
  /** Trả nhu cầu đã chỉnh để kiểm tra lượt trao đổi tiếp cũng gắn với đúng tài khoản. */
  @Post('ai-chat') chat() { return { needs: { people: 4 }, changes: [], note: 'Đã cập nhật' }; }
}

describe('Lưu hội thoại AI và kiểm soát lịch sử', () => {
  let app: INestApplication;
  const db = {
    aiInteraction: { create: vi.fn(), update: vi.fn(), findMany: vi.fn() },
    user: { findUniqueOrThrow: vi.fn() }, loyaltyEntry: { findMany: vi.fn() },
  };
  beforeEach(async () => {
    vi.clearAllMocks();
    db.aiInteraction.create.mockResolvedValue({ id: 'chat1' }); db.aiInteraction.update.mockResolvedValue({}); db.aiInteraction.findMany.mockResolvedValue([]);
    db.user.findUniqueOrThrow.mockResolvedValue({ loyaltyPoints: 4 }); db.loyaltyEntry.findMany.mockResolvedValue([]);
    const module = await Test.createTestingModule({ imports: [CustomerActivityModule], controllers: [FakeAiController] })
      .overrideProvider(PrismaService).useValue(db)
      // Giả lập xác minh phiên hết hạn và tra vai trò tài khoản để kiểm tra quyền đọc lịch sử.
      .overrideProvider(AuthService).useValue({ verifyToken: (token: string) => { if (token === 'expired') throw new Error('expired'); return token; }, getUser: async (id: string) => ({ id, role: id === 'admin' ? 'ADMIN' : 'CUSTOMER', isActive: true }) }).compile();
    app = module.createNestApplication(); app.setGlobalPrefix('api'); await app.init();
  });
  afterEach(async () => { await app.close(); });
  it('Guest: lưu câu hỏi, kết quả, phát cookie phiên và không lưu khóa/header', async () => {
    const result = await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: '3 người picnic', apiKey: 'DO_NOT_STORE' }).expect(201);
    expect(result.headers['set-cookie'][0]).toContain('dayora_ai_session=');
    expect(result.headers['set-cookie'][0]).toContain('HttpOnly');
    const data = db.aiInteraction.create.mock.calls[0][0].data;
    expect(data).toMatchObject({ question: '3 người picnic', kind: 'PARSE', guestSessionId: expect.any(String) });
    expect(data.userId).toBeUndefined(); expect(JSON.stringify(data)).not.toContain('DO_NOT_STORE');
    expect(db.aiInteraction.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'SUCCESS', response: expect.objectContaining({ people: 3, budget: 600000 }) } }));
  });
  it('đăng nhập: gắn đúng chủ tài khoản và ghi cả lượt trao đổi tiếp', async () => {
    await request(app.getHttpServer()).post('/api/kits/ai-chat').set('Cookie', 'access_token=customer-a').send({ text: 'Thêm 1 người' }).expect(201);
    expect(db.aiInteraction.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ userId: 'customer-a', kind: 'CHAT', question: 'Thêm 1 người' }) }));
  });
  it('giữ mã phiên Guest, không tin token hết hạn', async () => {
    const guest = 'c14385f6-f6e8-4005-aab1-f0e580cb12e9';
    await request(app.getHttpServer()).post('/api/kits/ai-parse').set('Cookie', 'access_token=expired; dayora_ai_session=' + guest).send({ text: 'picnic' }).expect(201);
    expect(db.aiInteraction.create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ userId: undefined, guestSessionId: guest }) }));
  });
  it('AI lỗi vẫn lưu câu hỏi và trạng thái thất bại, không lưu lỗi nội bộ', async () => {
    await request(app.getHttpServer()).post('/api/kits/ai-parse').send({ text: 'fail' }).expect(503);
    expect(db.aiInteraction.update).toHaveBeenCalledWith(expect.objectContaining({ data: { status: 'FAILED', errorMessage: expect.not.stringContaining('PRIVATE') } }));
  });
  it('khách chỉ đọc lịch sử và điểm của mình, không dùng userId trên query', async () => {
    await request(app.getHttpServer()).get('/api/me/ai-history?userId=other').set('Cookie', 'access_token=customer-a').expect(200);
    expect(db.aiInteraction.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'customer-a' }, take: 20 }));
    const result = await request(app.getHttpServer()).get('/api/me/loyalty?userId=other').set('Cookie', 'access_token=customer-a').expect(200);
    expect(result.body).toMatchObject({ balance: 4, pointValue: 1000, earnSpend: 100000 });
    expect(db.loyaltyEntry.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 'customer-a' } }));
  });
  it('chặn Guest đọc lịch sử/điểm và chặn Customer vào lịch sử toàn hệ thống', async () => {
    await request(app.getHttpServer()).get('/api/me/ai-history').expect(401);
    await request(app.getHttpServer()).get('/api/me/loyalty').expect(401);
    await request(app.getHttpServer()).get('/api/admin/ai-history').set('Cookie', 'access_token=customer-a').expect(403);
    await request(app.getHttpServer()).get('/api/admin/ai-history').set('Cookie', 'access_token=admin').expect(200);
  });
});
