/**
 * Cấu hình trình duyệt, máy chủ và phạm vi ca kiểm thử giao diện Playwright.
 */

import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: './tests/ui', testMatch: 'promotion-preview.preview.ts', workers: 1,
  reporter: [['list'], ['json', { outputFile: 'test-results/promotion-preview/results.json' }]],
  outputDir: 'test-results/promotion-preview/artifacts',
  use: { baseURL: 'http://127.0.0.1:4181', reducedMotion: 'reduce', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  projects: [{ name: 'desktop-1366', use: { viewport: { width: 1366, height: 900 } } }, { name: 'mobile-390', use: { viewport: { width: 390, height: 844 } } }],
});
