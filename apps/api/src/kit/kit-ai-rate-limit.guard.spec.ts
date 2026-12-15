import type { ExecutionContext } from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { KitAiRateLimitGuard } from './kit-ai-rate-limit.guard';

function makeContext(ip?: string) {
  const response = { setHeader: vi.fn() };
  const request = { ip, socket: { remoteAddress: ip } };
  const context = { switchToHttp: () => ({ getRequest: () => request, getResponse: () => response }) } as unknown as ExecutionContext;
  return { context, response };
}

describe('KitAiRateLimitGuard', () => {
  afterEach(() => vi.restoreAllMocks());

  it('separates IP addresses and resets after the window', () => {
    const clock = vi.spyOn(Date, 'now').mockReturnValue(1000);
    const guard = new KitAiRateLimitGuard();
    const first = makeContext('192.0.2.1');
    const second = makeContext('192.0.2.2');
    for (let i = 0; i < 10; i++) expect(guard.canActivate(first.context)).toBe(true);
    clock.mockReturnValue(2000);
    expect(() => guard.canActivate(first.context)).toThrow();
    expect(first.response.setHeader).toHaveBeenCalledWith('Retry-After', '599');
    expect(guard.canActivate(second.context)).toBe(true);
    clock.mockReturnValue(601000);
    expect(guard.canActivate(first.context)).toBe(true);
  });

  it('uses a shared fallback when the client IP is unavailable', () => {
    const guard = new KitAiRateLimitGuard();
    const client = makeContext();
    for (let i = 0; i < 10; i++) guard.canActivate(client.context);
    expect(() => guard.canActivate(client.context)).toThrow();
  });
});
