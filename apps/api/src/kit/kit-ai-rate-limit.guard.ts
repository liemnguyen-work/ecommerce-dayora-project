/**
 * Giới hạn lưu lượng gọi trợ lý AI theo IP trước khi sử dụng dịch vụ bên ngoài.
 */

import { CanActivate, ExecutionContext, HttpException, Injectable } from '@nestjs/common';
import type { Request, Response } from 'express';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 10;
const MAX_ENTRIES = 10000;

@Injectable()
export class KitAiRateLimitGuard implements CanActivate {
  private readonly clients = new Map<string, { count: number; expiresAt: number }>();

  /**
   * Kiểm tra cửa sổ số lượt gọi theo IP và dọn trạng thái cũ để hạn chế lạm dụng API AI.
   */
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const ip = request.ip || request.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    for (const [key, entry] of this.clients) {
      if (entry.expiresAt <= now) this.clients.delete(key);
    }
    let entry = this.clients.get(ip);
    if (!entry) {
      if (this.clients.size >= MAX_ENTRIES) {
        const earliest = Math.min(...Array.from(this.clients.values(), (value) => value.expiresAt));
        this.reject(response, earliest - now);
      }
      entry = { count: 0, expiresAt: now + WINDOW_MS };
      this.clients.set(ip, entry);
    }
    if (entry.count >= MAX_REQUESTS) this.reject(response, entry.expiresAt - now);
    entry.count += 1;
    return true;
  }

  /**
   * Trả HTTP 429 và Retry-After để client biết khi nào có thể thử lại.
   */
  private reject(response: Response, waitMs: number): never {
    response.setHeader('Retry-After', String(Math.max(1, Math.ceil(waitMs / 1000))));
    throw new HttpException('Too many requests. Please try again later.', 429);
  }
}
