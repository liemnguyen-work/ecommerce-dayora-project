/**
 * Cấu hình trình duyệt, máy chủ và phạm vi ca kiểm thử giao diện Playwright.
 */

import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/ui', fullyParallel: false, workers: 1,
  reporter: [['list'], ['json', { outputFile: 'test-results/catalog-completion/results.json' }]],
  outputDir: 'test-results/catalog-completion/artifacts',
  use: { baseURL: 'http://127.0.0.1:4173', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop-1366', use: { viewport: { width: 1366, height: 900 } } },
    { name: 'mobile-390', use: { viewport: { width: 390, height: 844 } } },
  ],
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173', reuseExistingServer: false,
    env: { VITE_API_URL: '/api' },
  },
});
