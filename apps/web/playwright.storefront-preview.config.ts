/**
 * Cấu hình trình duyệt, máy chủ và phạm vi ca kiểm thử giao diện Playwright.
 */

import { defineConfig } from '@playwright/test';
import preview from './playwright.promotion-preview.config';
export default defineConfig({ ...preview, testMatch: ['storefront-experience.preview.ts', 'home-lower.preview.ts', 'navigation-preview.preview.ts'],
  reporter: [['list'], ['json', { outputFile: 'test-results/storefront-experience/results.json' }]],
  outputDir: 'test-results/storefront-experience/artifacts',
});
