/**
 * Cấu hình trình duyệt, máy chủ và phạm vi ca kiểm thử giao diện Playwright.
 */

import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// Tách cổng và thư mục kết quả để kiểm tra AI không ghi đè minh chứng catalog.
export default defineConfig({ ...base,
  testMatch: 'kit-ai-experience.spec.ts',
  reporter: [['list'], ['json', { outputFile: 'test-results/kit-ai-experience/results.json' }]],
  outputDir: 'test-results/kit-ai-experience/artifacts',
  use: { ...base.use, baseURL: 'http://127.0.0.1:4176' },
  webServer: { command: 'npm run dev -- --host 127.0.0.1 --port 4176 --strictPort', url: 'http://127.0.0.1:4176', reuseExistingServer: false, env: { VITE_API_URL: '/api' } },
});
