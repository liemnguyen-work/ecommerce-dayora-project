/**
 * Cấu hình trình duyệt, máy chủ và phạm vi ca kiểm thử giao diện Playwright.
 */

import { defineConfig } from '@playwright/test';
import base from './playwright.config';
export default defineConfig({ ...base, testMatch: 'promotion-detail.spec.ts',
  reporter: [['list'], ['json', { outputFile: 'test-results/promotion-detail/results.json' }]],
  outputDir: 'test-results/promotion-detail/artifacts',
  use: { ...base.use, baseURL: 'http://127.0.0.1:4177', reducedMotion: 'reduce' },
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 4177 --strictPort', url: 'http://127.0.0.1:4177', reuseExistingServer: false, env: { VITE_API_URL: '/api' } },
});
