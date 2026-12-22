/** Kiểm tra API tình trạng dịch vụ trả bảy ký tự đầu của mã phiên bản hoặc giá trị local khi chạy trên máy. */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppController } from './app.controller';

describe('AppController', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns the first seven characters of the deployed commit', () => {
    vi.stubEnv('RENDER_GIT_COMMIT', '6dd41dc688c223dedcf752c0f81a6b076a5ffb01');

    expect(new AppController().health()).toEqual({
      status: 'ok',
      service: 'dayora-api',
      sha: '6dd41dc',
    });
  });

  it('returns local when the deploy commit is unavailable', () => {
    vi.stubEnv('RENDER_GIT_COMMIT', undefined);

    expect(new AppController().health()).toEqual({
      status: 'ok',
      service: 'dayora-api',
      sha: 'local',
    });
  });
});
