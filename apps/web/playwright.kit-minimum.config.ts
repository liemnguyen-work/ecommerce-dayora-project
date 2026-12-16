/**
 * Cấu hình trình duyệt, máy chủ và phạm vi ca kiểm thử giao diện Playwright.
 */

import { defineConfig } from '@playwright/test';
import base from './playwright.config';
export default defineConfig({ ...base, testMatch: 'kit-minimum.preview.ts', reporter: [['list'], ['json', { outputFile: 'test-results/kit-minimum/results.json' }]], outputDir: 'test-results/kit-minimum/artifacts', use: { ...base.use, baseURL: 'http://127.0.0.1:4182' }, webServer: undefined });
