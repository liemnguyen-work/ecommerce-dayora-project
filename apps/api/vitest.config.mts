/**
 * Cấu hình thu thập và chạy kiểm thử tự động bằng Vitest.
 */

import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.spec.ts'],
  },
});