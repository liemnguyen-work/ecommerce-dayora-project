// Đối chiếu số lượng sản phẩm trên trang chủ, thao tác hỏi đáp và phản hồi khi thêm giỏ thành công hoặc thất bại.
// Chỉ kiểm tra giao diện cục bộ khi được chọn. Xác minh bản xem trước độc lập trước khi thao tác.
import { test, expect } from '@playwright/test';
test.beforeEach(async ({ request }) => {
  expect(await (await request.get('/api/health')).json()).toMatchObject({ service: 'dayora-promotion-preview', realDatabase: false, externalWrites: false });
});

test('home matches reference copy, shows API counts and opens the four-person kit example', async ({ page, request }, info) => {
  const data = await (await request.get('/api/products?limit=1')).json();
  const categories = await (await request.get('/api/categories')).json();
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveAttribute('aria-label', 'Gói gọn đồ dùng, mở trọn cuộc vui.');
  await expect(page.locator('.home-hero-eyebrow')).toHaveText('Đồ dùng cho chuyến đi trong ngày');
  await expect(page.locator('.home-hero-numbers dd').nth(0)).toHaveText(String(data.total));
  await expect(page.locator('.home-hero-numbers dd').nth(1)).toHaveText(String(categories.length));
  await expect(page.locator('.home-hero-mark')).toHaveText('cuộc vui.');
  await expect(page.locator('.home-hero-actions a').nth(1)).toHaveAttribute('href', '/san-pham');
  await expect(page.locator('.home-hero-kit a')).toHaveAttribute('href', '/tao-bo?scenario=PICNIC&people=4');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: info.outputPath('home-restyled.png') });
  await page.locator('.home-hero-kit a').click();
  await expect(page.getByRole('spinbutton', { name: 'Số người', exact: true })).toHaveValue('4');
});

test('missing hero count data does not invent catalog totals or block navigation', async ({ page }) => {
  await page.route('**/api/products?limit=1', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'Preview outage' }) }));
  await page.route('**/api/categories', route => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.goto('/');
  await expect(page.locator('.home-hero-numbers dd').nth(0)).toHaveText('—');
  await expect(page.locator('.home-hero-numbers dd').nth(1)).toHaveText('—');
  await expect(page.locator('.home-hero-actions a').first()).toHaveAttribute('href', '/tao-bo');
});

test('about reference layout preserves eight members, promises and keyboard FAQ', async ({ page }, info) => {
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/ve-chung-toi');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Gói gọn đồ dùng,');
  await expect(page.locator('.about-logo')).toBeVisible();
  await expect(page.locator('.promise-card')).toHaveCount(3);
  await expect(page.locator('.team-card')).toHaveCount(8);
  const faq = page.locator('.about-faq-item').first(); const trigger = faq.getByRole('button');
  await trigger.focus(); await page.keyboard.press('Enter');
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(faq.getByRole('region')).toBeVisible();
  await page.keyboard.press('Enter'); await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: info.outputPath('about-restyled.png'), fullPage: true });
  await expect(page.locator('.about-action')).toHaveAttribute('href', '/tao-bo');
  expect(errors).toEqual([]);
});

test('catalog hover and press are visible and add waits for actual success', async ({ page, request }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const data = await (await request.get('/api/products')).json();
  const first = data.items[0]; const sku = first.skus[0];
  let writes = 0; let complete: (() => void) | undefined;
  const gate = new Promise<void>(resolve => { complete = resolve; });
  await page.route('**/api/cart/items', async route => { writes++; await gate; await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ items: [{ id: 'visual-only', sku: { ...sku, product: first }, quantity: 1, lineTotal: sku.effectivePrice }], subtotal: sku.effectivePrice, warnings: [] }) }); });
  await page.goto('/san-pham');
  const card = page.locator('.catalog-card--open').first();
  const button = card.getByRole('button');
  await button.hover();
  await expect(button).toHaveCSS('background-color', 'rgb(200, 72, 60)');
  await page.mouse.down();
  await expect.poll(() => button.evaluate(el => getComputedStyle(el).transform)).toContain('0.97');
  await page.screenshot({ path: info.outputPath('catalog-button-pressed.png') });
  await page.mouse.move(2,2); await page.mouse.up();
  await button.click(); await expect(button).toBeDisabled();
  await expect(button).toHaveAttribute('aria-busy', 'true');
  await expect(button).toHaveText('Đang thêm…');
  await expect.poll(() => writes).toBe(1);
  await expect(card.getByText('Đã thêm vào giỏ.', { exact: true })).toHaveCount(0);
  complete!();
  await expect(button).toHaveText('✓ Đã thêm vào giỏ');
  await expect(button).toBeEnabled();
  await expect(card.getByRole('status')).toHaveText('Đã thêm vào giỏ.');
  expect(writes).toBe(1);
  await page.screenshot({ path: info.outputPath('catalog-add-feedback.png') });
});

test('failed add has no success label and reduced motion keeps keyboard feedback', async ({ page }) => {
  await page.route('**/api/cart/items', route => route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ message: 'Số lượng đã thay đổi, vui lòng thử lại.' }) }));
  await page.goto('/san-pham');
  const card = page.locator('.catalog-card--open').first(); const button = card.getByRole('button');
  await button.focus(); await page.keyboard.press('Enter');
  await expect(card.getByRole('status')).toContainText('Số lượng đã thay đổi');
  await expect(button).toHaveText('+ Thêm vào giỏ'); await expect(button).toBeEnabled();
  await expect(button).toHaveCSS('transform', 'none');
});

test('guest add preserves login return path without a cart write', async ({ page }) => {
  let writes = 0;
  await page.route('**/api/auth/me', route => route.fulfill({ status: 401, contentType: 'application/json', body: '{}' }));
  await page.route('**/api/cart/items', route => { writes++; return route.fulfill({ status: 403 }); });
  await page.goto('/san-pham?category=TM');
  await page.locator('.catalog-card--open').first().getByRole('button').click();
  await expect(page).toHaveURL(/dang-nhap\?next=.*category%3DTM.*reason=cart/);
  expect(writes).toBe(0);
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('dayora:pendingAdd') ?? '{}').quantity)).toBe(1);
});

test('intro remains skippable with normal motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const skip = page.getByRole('button', { name: /Bỏ qua giới thiệu/ });
  await expect(skip).toBeVisible(); await skip.click();
  await expect(page.locator('.home-hero-copy')).toBeVisible();
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
});
