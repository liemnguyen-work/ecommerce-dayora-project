// Kiểm tra thay đổi từ trang quản trị, mã từng chương trình và cách hiển thị giá gốc cùng giá bán trên danh mục.
// Chỉ chạy trên bản xem trước trong bộ nhớ đã được mở riêng, giữ nguyên dữ liệu website và QA.
import { test, expect } from '@playwright/test';
const id = '0d3797d7-c916-4e43-aead-0667f73ad032';
test('local preview connects admin and public services and displays the reviewed sale data', async ({ page, request }, info) => {
  const health = await request.get('/api/health');
  expect(await health.json()).toMatchObject({ service: 'dayora-promotion-preview', realDatabase: false, externalWrites: false });
  const original = (await (await request.get('/api/admin/promotions')).json()).find((item: { id: string }) => item.id === id);
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto('/uu-dai/' + id);
    await expect(page.getByRole('heading', { level: 1, name: 'Ưu đãi mùa picnic' })).toBeVisible();
    await expect(page.getByLabel('Mã của chương trình')).toHaveValue('DAYORA10');
    await page.screenshot({ path: info.outputPath('promotion-detail-local-preview.png'), fullPage: true });
    await page.goto('/admin?muc=khuyen-mai');
    await page.getByText('Sửa khuyến mãi', { exact: true }).first().click();
    const edit = page.locator('details').filter({ has: page.getByText('Sửa khuyến mãi', { exact: true }) }).first();
    await edit.getByRole('textbox', { name: 'Nội dung ưu đãi', exact: true }).fill('Nội dung kiểm tra kết nối từ quản trị local.');
    await edit.getByRole('button', { name: 'Lưu khuyến mãi', exact: true }).click();
    await expect(page.getByText('Đã cập nhật khuyến mãi.', { exact: true })).toBeVisible();
    await page.screenshot({ path: info.outputPath('promotion-admin-local-preview.png'), fullPage: true });
    await page.goto('/uu-dai/' + id);
    await expect(page.getByText('Nội dung kiểm tra kết nối từ quản trị local.', { exact: true })).toBeVisible();
    await page.goto('/san-pham');
    await expect(page.locator('.catalog-card del')).toHaveCount(6);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: info.outputPath('promotion-catalog-local-preview.png'), fullPage: true });
    const products = await (await request.get('/api/products')).json();
    const discounted = products.items.flatMap((item: { skus: Array<{ price: number; salePrice: number | null }> }) => item.skus).filter((sku: { price: number; salePrice: number | null }) => sku.salePrice !== null && sku.salePrice < sku.price);
    expect(discounted).toHaveLength(8);
    expect(errors).toEqual([]);
  } finally {
    const restored = await request.patch('/api/admin/promotions/' + id, { data: { description: original.description, terms: original.terms, voucherId: original.voucherId } });
    expect(restored.ok()).toBe(true);
  }
});


test('three offers have real voucher associations and matching category shopping links', async ({ page, request }, info) => {
  expect(await (await request.get('/api/health')).json()).toMatchObject({ realDatabase: false, externalWrites: false });
  const offers = await (await request.get('/api/promotions')).json();
  expect(offers).toHaveLength(3);
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/#promotions');
  const list = page.locator('.home-promotion-list');
  await expect(list.locator('article')).toHaveCount(3);
  await list.screenshot({ path: info.outputPath('three-offers-local-preview.png') });
  for (const campaign of [
    { id: 'b96eeb81-0465-4862-948c-2e7c7aa50a01', name: 'Giữ mát cho ngày đi chơi', code: 'PICNIC50K', category: 'GN' },
    { id: 'b96eeb81-0465-4862-948c-2e7c7aa50a02', name: 'Uống mát, mang gọn', code: 'DAYORA10', category: 'BL' },
  ]) {
    await page.goto('/uu-dai/' + campaign.id);
    await expect(page.getByRole('heading', { level: 1, name: campaign.name })).toBeVisible();
    const code = page.getByLabel('Mã của chương trình');
    await expect(code).toHaveValue(campaign.code);
    await expect(code).toHaveCSS('text-align', 'center');
    expect(await code.evaluate(el => el.getBoundingClientRect().height)).toBe(64);
    const style = await code.evaluate(el => { const s = getComputedStyle(el); return { top: s.paddingTop, bottom: s.paddingBottom }; });
    expect(style.top).toBe(style.bottom);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.screenshot({ path: info.outputPath(campaign.category + '-offer-detail.png'), fullPage: true });
    const shop = page.getByRole('link', { name: 'Xem sản phẩm theo chương trình' });
    await expect(shop).toHaveAttribute('href', '/san-pham?category=' + campaign.category);
    await shop.click();
    await expect(page).toHaveURL(new RegExp('category=' + campaign.category));
    await expect(page.locator('.catalog-card--open').first()).toBeVisible();
    if (!(await page.getByRole('combobox', { name: 'Nhóm hàng', exact: true }).isVisible())) await page.locator('.catalog-filters summary').click();
    await expect(page.getByRole('combobox', { name: 'Nhóm hàng', exact: true })).toHaveValue(campaign.category);
    const data = await (await request.get('/api/products?category=' + campaign.category)).json();
    expect(data.items.length).toBeGreaterThan(0);
    expect(data.items.every((item: { category: { code: string } }) => item.category.code === campaign.category)).toBe(true);
    await page.screenshot({ path: info.outputPath(campaign.category + '-catalog.png') });
  }
  expect(errors).toEqual([]);
});

test('catalog keeps sale prices compact, opens details with filters and retains variant selection', async ({ page, request }, info) => {
  expect(await (await request.get('/api/health')).json()).toMatchObject({ realDatabase: false, externalWrites: false });
  await page.goto('/san-pham');
  await expect(page.locator('.catalog-card--open')).toHaveCount(26);
  const card = page.locator('.catalog-card--open').first();
  await expect(card).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(card).toHaveCSS('border-top-width', '0px');
  await expect(card.locator('.catalog-card__category')).toHaveText('Thảm picnic');
  await expect(card.locator('del')).toContainText('149.000');
  await expect(card.locator('.catalog-card__price')).toContainText('129.000');
  const button = card.getByRole('button');
  await expect(button).toHaveText('+ Thêm vào giỏ');
  const buttonBox = await button.boundingBox(); const cardBox = await card.boundingBox();
  expect(buttonBox!.width).toBeCloseTo(cardBox!.width, 0);
  const cardHeight = cardBox!.height; const imageHeight = (await card.locator('.catalog-image').boundingBox())!.height;
  expect(cardHeight - imageHeight).toBeLessThan(220);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await page.screenshot({ path: info.outputPath('catalog-restyled.png') });
  await page.goto('/san-pham?category=BL');
  const variant = page.locator('.catalog-card--open').filter({ has: page.getByRole('heading', { name: 'Ly picnic có nắp 350 ml', exact: true }) });
  await expect(variant).toBeVisible();
  await variant.getByRole('button', { name: /Chọn biến thể/ }).click();
  await expect(page).toHaveURL(/\/san-pham\/[^?]+\?category=BL$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Ly picnic có nắp 350 ml');
});
