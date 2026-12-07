import {
  HttpException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import type { Request, Response } from 'express';

const windowMs = 15 * 60_000;
const maxAttempts = 5;

@Injectable()
export class AuthRateLimit {
  private readonly failures = new Map<
    string,
    {
      count: number;
      expires: number;
      pending: number;
    }
  >();

  async run<T>(
    req: Request,
    res: Response,
    email: string,
    action: () => Promise<T>,
  ): Promise<T> {
    if (process.env.DISABLE_RATE_LIMIT === '1') {
      return action();
    }

    const key = `${req.ip ?? req.socket?.remoteAddress ?? 'unknown'}:${email.trim().toLowerCase()}`;

    const now = Date.now();

    let entry = this.failures.get(key);

    if (!entry || entry.expires <= now) {
      entry = {
        count: 0,
        expires: now + windowMs,
        pending: 0,
      };

      this.failures.set(key, entry);
    }

    if (entry.count + entry.pending >= maxAttempts) {
      const retryAfter = Math.max(
        1,
        Math.ceil((entry.expires - now) / 1000),
      );

      res.setHeader('Retry-After', String(retryAfter));

      throw new HttpException(
        'Quá nhiều lần đăng nhập sai. Vui lòng thử lại sau.',
        429,
      );
    }
    entry.pending += 1;

    try {
      const result = await action();

      if (this.failures.get(key) === entry) {
        this.failures.delete(key);
      }

      return result;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        entry.count += 1;
      }

      throw error;
    } finally {
      entry.pending -= 1;
    }
  }
}
