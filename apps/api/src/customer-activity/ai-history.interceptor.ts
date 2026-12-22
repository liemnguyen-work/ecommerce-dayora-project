import { Injectable, type CallHandler, type ExecutionContext, type NestInterceptor } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { Request, Response } from 'express';
import { catchError, from, map, mergeMap, type Observable } from 'rxjs';
import { AuthService } from '../auth/auth.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';

/** Ghi cả yêu cầu và kết quả AI, không lưu cookie đăng nhập hoặc khóa Gemini. */
@Injectable()
export class AiHistoryInterceptor implements NestInterceptor {
  /** Dùng dịch vụ xác thực để nhận diện người hỏi trước khi lưu lịch sử qua Prisma. */
  constructor(private readonly prisma: PrismaService, private readonly auth: AuthService) {}

  /** Ghi lượt hỏi khi nhận yêu cầu phân tích hoặc trò chuyện. Chỉ trả mã lượt khi đã lưu kết quả thành công. */
  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const req = context.switchToHttp().getRequest<Request>();
    if (req.method !== 'POST' || !/\/kits\/ai-(parse|chat)(?:\?|$)/.test(req.originalUrl)) return next.handle();
    const res = context.switchToHttp().getResponse<Response>();
    const cookies = (req.headers.cookie ?? '').split(';').map(part => part.trim());
    const token = cookies.find(part => part.startsWith('access_token='))?.slice(13);
    let userId: string | undefined;
    if (token) {
      try { userId = (await this.auth.getUser(this.auth.verifyToken(token))).id; }
      catch { /* Phiên hết hạn được xử lý như khách vãng lai, không nhận danh tính từ trình duyệt. */ }
    }
    const oldGuest = cookies.find(part => part.startsWith('dayora_ai_session='))?.slice(18);
    const guestSessionId = userId ? undefined : oldGuest && /^[0-9a-f-]{36}$/i.test(oldGuest) ? oldGuest : randomUUID();
    if (!userId && oldGuest !== guestSessionId) res.cookie('dayora_ai_session', guestSessionId, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 30 * 86400_000, path: '/api' });
    // Chỉ ghi nội dung có cấu trúc đã giới hạn bởi bộ tiếp nhận JSON. Không lưu header hoặc bí mật.
    const body = req.body as { text?: unknown };
    const record = await this.prisma.aiInteraction.create({ data: {
      userId, guestSessionId, kind: req.originalUrl.includes('ai-chat') ? 'CHAT' : 'PARSE',
      question: typeof body?.text === 'string' ? body.text.slice(0, 2000) : '',
    } });
    return next.handle().pipe(
      // Giỏ hàng dùng mã lượt tư vấn đã lưu thành công. Nếu yêu cầu thất bại, lịch sử chỉ hiển thị thông báo chung.
      mergeMap(result => from(this.prisma.aiInteraction.update({ where: { id: record.id }, data: { status: 'SUCCESS', response: JSON.parse(JSON.stringify(result ?? null)) as Prisma.InputJsonValue } })).pipe(map(() => ({ ...(result as Record<string, unknown>), aiInteractionId: record.id })))),
      catchError((error: unknown) => from(this.prisma.aiInteraction.update({ where: { id: record.id }, data: { status: 'FAILED', errorMessage: 'Không thể xử lý yêu cầu AI. Vui lòng thử lại.' } })).pipe(mergeMap(() => { throw error; }))),
    );
  }
}
