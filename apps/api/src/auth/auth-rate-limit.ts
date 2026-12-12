import { HttpException, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import type { Request, Response } from 'express';
import { createHmac, randomBytes } from 'node:crypto';
const WINDOW_MS = 15 * 60 * 1000;
const BLOCK_MS = 15 * 60 * 1000;
const MAX_FAILURES = 5;
const MAX_ENTRIES = 10000;

type AttemptState = { failures: number; startedAt: number; blockedUntil?: number };
type LoginDiagnostic = { requestId?: string; groupId: string };
type LoginOutcome = 'accepted' | 'unauthorized' | 'blocked' | 'error' | 'disabled';

export class LoginRateLimitException extends HttpException {
  constructor(readonly retryAfterSeconds: number) {
    super('Quá nhiều lần thử đăng nhập. Vui lòng thử lại sau.', 429);
  }
}

@Injectable()
export class AuthRateLimit {
  private readonly attempts = new Map<string, AttemptState>();
  private readonly queues = new Map<string, Promise<void>>();
  private readonly logger = new Logger(AuthRateLimit.name);
  private readonly qaGroupKey = process.env.RENDER_SERVICE_NAME === 'dayora-api-qa'
    ? randomBytes(32)
    : undefined;

  private logAttempt(
    diagnostic: LoginDiagnostic | undefined,
    failuresBefore: number | null,
    failuresAfter: number | null,
    outcome: LoginOutcome,
  ): void {
    if (!diagnostic) return;
    this.logger.log(JSON.stringify({
      event: 'auth.sec08',
      ...diagnostic,
      failuresBefore,
      failuresAfter,
      outcome,
    }));
  }

  async run<T>(
    req: Request,
    res: Response,
    email: string,
    action: () => Promise<T>,
    diagnosticRoute?: 'login',
  ): Promise<T> {
    const ip = req.ip ?? req.socket?.remoteAddress ?? 'unknown';
    const identity = `${ip}|${email.trim().toLowerCase()}`;
    const header = req.headers?.['rndr-id'];
    const requestId = typeof header === 'string' &&
      /^[0-9a-f]{8}(?:-[0-9a-f]{4}){2}(?:-[0-9a-f]{4}-[0-9a-f]{12})?$/i.test(header)
      ? header
      : undefined;
    const diagnostic = diagnosticRoute === 'login' && this.qaGroupKey
      ? {
        requestId,
        groupId: createHmac('sha256', this.qaGroupKey).update(identity.trim().toLowerCase()).digest('hex').slice(0, 32),
      }
      : undefined;

    if (
      process.env.DISABLE_RATE_LIMIT === '1' &&
      process.env.NODE_ENV !== 'production'
    ) {
      this.logAttempt(diagnostic, null, null, 'disabled');
      return action();
    }

    try {
      return await this.attempt(identity, action, diagnostic);
    } catch (error: unknown) {
      if (error instanceof LoginRateLimitException) {
        res.setHeader(
          'Retry-After',
          String(error.retryAfterSeconds),
        );
      }

      throw error;
    }
  }

  // Xử lý tuần tự theo khóa IP và email để các yêu cầu đồng thời không vượt bộ đếm.
  async attempt<T>(identity: string, operation: () => Promise<T>, diagnostic?: LoginDiagnostic): Promise<T> {
    const key = identity.trim().toLowerCase();
    const previous = this.queues.get(key) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>((resolve) => { release = resolve; });
    const tail = previous.then(() => current);
    this.queues.set(key, tail);
    await previous;

    let failuresBefore = 0;
    let failuresAfter = 0;
    let outcome: LoginOutcome = 'error';
    try {
      const now = Date.now();
      let state = this.attempts.get(key);
      if (state && (
        (state.blockedUntil !== undefined && state.blockedUntil <= now) ||
        (state.blockedUntil === undefined && state.startedAt + WINDOW_MS <= now)
      )) {
        this.attempts.delete(key);
        state = undefined;
      }
      failuresBefore = state?.failures ?? 0;
      failuresAfter = failuresBefore;
      if (state?.blockedUntil !== undefined) {
        outcome = 'blocked';
        throw new LoginRateLimitException(Math.ceil((state.blockedUntil - now) / 1000));
      }

      // Giới hạn bộ nhớ, ưu tiên xóa trạng thái hết hạn.
      if (!state && this.attempts.size >= MAX_ENTRIES) {
        for (const [storedKey, entry] of this.attempts) {
          const expiresAt = entry.blockedUntil ?? entry.startedAt + WINDOW_MS;
          if (expiresAt <= now) this.attempts.delete(storedKey);
        }
        if (this.attempts.size >= MAX_ENTRIES) {
          const oldestKey = this.attempts.keys().next().value;
          if (oldestKey !== undefined) this.attempts.delete(oldestKey);
        }
      }

      try {
        const result = await operation();
        this.attempts.delete(key);
        outcome = 'accepted';
        failuresAfter = 0;
        return result;
      } catch (error: unknown) {
        if (error instanceof UnauthorizedException) {
          const failedAt = Date.now();
          if (!state || state.startedAt + WINDOW_MS <= failedAt) {
            state = { failures: 0, startedAt: failedAt };
          }
          state.failures += 1;
          if (state.failures >= MAX_FAILURES) {
            state.blockedUntil = failedAt + BLOCK_MS;
          }
          this.attempts.set(key, state);
          outcome = 'unauthorized';
          failuresAfter = state.failures;
        }
        throw error;
      }
    } finally {
      release();
      if (this.queues.get(key) === tail) this.queues.delete(key);
      this.logAttempt(diagnostic, failuresBefore, failuresAfter, outcome);
    }
  }
}
