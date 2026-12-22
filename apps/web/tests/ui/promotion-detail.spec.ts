// Đối chiếu nội dung ưu đãi từ trang quản trị đến trang khách hàng, gồm điều kiện dùng mã và liên kết mua sắm.

import { test, expect, type Page } from '@playwright/test';
/** Tạo mới ưu đãi picnic kèm mã giảm giá cho mỗi ca để thay đổi của ca trước không ảnh hưởng ca sau. */
const promotion = () => ({ id: 'p1', title: 'Ưu đãi mùa picnic', subtitle: 'Chuẩn bị đồ cho chuyến đi cùng DAYORA.', description: 'Nội dung được quản trị cho chương trình picnic.', terms: 'Mỗi đơn sử dụng một mã. Phí giao tính theo địa chỉ.', imageUrl: '/home/trip-picnic.jpg', linkUrl: '/san-pham?scenario=PICNIC', startsAt: '2026-12-01T00:00:00+07:00', endsAt: '2027-06-30T23:59:59+07:00', isActive: true, voucherId: 'v1', voucher: { code: 'DAYORA10', description: 'Giảm 10%', percentOff: 10, amountOff: null, maxDiscount: 50000, minOrderValue: 300000, perUserLimit: 1, startsAt: '2026-12-01', endsAt: '2027-06-30', available: true } });
type Promo = ReturnType<typeof promotion>;

/** Giả lập dữ liệu quản trị và trang công khai dùng chung một ưu đãi, có thể thay đổi tình trạng mã hoặc mô phỏng lỗi tải. */
async function fixture(page: Page, options: { failure?: boolean; missing?: boolean; voucher?: boolean; available?: boolean; hostile?: boolean } = {}) {
  const errors: string[] = []; const edits: Record<string, unknown>[] = [];
  page.on('pageerror', error => errors.push(error.message));
  let data = promotion(); let failed = options.failure ?? false;
  if (options.hostile) data.description = '<script>window.BAD_PROMO=true</script>';
  if (options.available === false) data.voucher.available = false;
  const products = Array.from({ length: 6 }, (_, i) => ({ id: 'product-' + i, name: 'Sản phẩm picnic ' + (i + 1), slug: 'picnic-' + i, description: '', material: 'Vải', scenarios: ['PICNIC'], category: { id: 'c1', code: 'TM', name: 'Thảm picnic' }, minPrice: 129000, skus: [{ id: 'sku-' + i, code: 'DAY-TM-001', color: 'Kem', price: 149000, salePrice: 129000, effectivePrice: 129000, availableStock: 50, inStock: true, unit: 'Tấm', imageUrl: '/products/DAY-TM-001.jpg' }] }));
  // writeText lưu mã vào trang thử để kiểm tra thao tác sao chép mà không ghi vào bộ nhớ tạm của máy.
  await page.addInitScript(() => { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (value: string) => { (window as unknown as { copiedCode: string }).copiedCode = value; } } }); });
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname.slice(4); const method = route.request().method();
    /** Gửi phản hồi JSON với mã HTTP để phân biệt ưu đãi không tồn tại và lỗi dịch vụ tạm thời. */
    const reply = (value: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(value) });
    if (path === '/auth/me') return reply({ id: 'admin', fullName: 'Admin mẫu', email: 'preview@dayora.local', role: 'ADMIN' });
    if (path === '/cart') return reply({ items: [], subtotal: 0, warnings: [] });
    if (path === '/products') return reply({ items: products, total: products.length });
    if (path === '/categories') return reply([{ id: 'c1', code: 'TM', name: 'Thảm picnic' }]);
    if (path === '/promotions') return reply([data]);
    if (path === '/admin/vouchers') return reply({ items: [{ id: 'v1', code: 'DAYORA10' }, { id: 'v2', code: 'PICNIC50K' }], total: 2, page: 1 });
    if (path === '/admin/promotions' && method === 'GET') return reply([{ ...data, link: data.linkUrl }]);
    if (path === '/admin/promotions/p1' && method === 'PATCH') { const body = route.request().postDataJSON() as Record<string, unknown>; edits.push(body); data = { ...data, ...body } as Promo; return reply(data); }
    if (path === '/promotions/p1') {
      if (options.missing) return reply({ message: 'Không tìm thấy ưu đãi' }, 404);
      if (failed) return reply({ message: 'Tạm thời lỗi' }, 503);
      return reply({ ...data, voucher: options.voucher === false ? null : data.voucher });
    }
    return reply({ message: 'Không có trong fixture' }, 404);
  });
  // recover tắt lỗi tải tạm thời để thử lại mà vẫn dùng dữ liệu ưu đãi ban đầu.
  return { errors, edits, products, recover: () => { failed = false; } };
}

/** Kiểm tra các trang ưu đãi, quản trị và sản phẩm không tràn ngang quá một điểm ảnh. */
async function noOverflow(page: Page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true); }

test('home offer opens its detail, then the configured product scope', async ({ page }) => {
  const data = await fixture(page); await page.goto('/');
  await page.getByRole('link', { name: 'Xem ưu đãi →', exact: true }).click();
  await expect(page).toHaveURL(/\/uu-dai\/p1$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ưu đãi mùa picnic');
  await page.getByRole('link', { name: /Xem sản phẩm theo chương trình/ }).click();
  await expect(page).toHaveURL(/\/san-pham\?scenario=PICNIC$/); await noOverflow(page); expect(data.errors).toEqual([]);
});
test('detail shows real voucher terms, dates and copy without claiming applied', async ({ page }, info) => {
  const data = await fixture(page); await page.goto('/uu-dai/p1');
  await expect(page.getByRole('heading', { name: 'Giảm 10%', exact: true })).toBeVisible();
  await expect(page.getByLabel('Mã của chương trình')).toHaveValue('DAYORA10');
  await expect(page.getByText('300.000', { exact: false })).toBeVisible();
  await expect(page.getByText('50.000', { exact: false })).toBeVisible();
  await expect(page.getByText('Nội dung được quản trị cho chương trình picnic.')).toBeVisible();
  await page.getByRole('button', { name: 'Sao chép mã', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Đã sao chép mã', exact: true })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { copiedCode: string }).copiedCode)).toBe('DAYORA10');
  await expect(page.getByRole('status')).toContainText('Nhập mã tại giỏ hàng');
  await noOverflow(page); expect(data.errors).toEqual([]);
  await page.screenshot({ path: info.outputPath('promotion-detail-local-fixture.png'), fullPage: true });
});
test('copy permission failure leaves a selectable code and explains the fallback', async ({ page }) => {
  await fixture(page); await page.goto('/uu-dai/p1');
  await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw new Error('denied'); }; });
  await page.getByRole('button', { name: 'Sao chép mã', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Bạn có thể chọn và sao chép');
  await expect(page.getByLabel('Mã của chương trình')).toBeFocused();
  await expect(page.getByRole('button', { name: 'Đã sao chép mã', exact: true })).toHaveCount(0);
});
test('legacy program without a voucher does not invent a code', async ({ page }) => {
  await fixture(page, { voucher: false }); await page.goto('/uu-dai/p1');
  await expect(page.getByText('Chương trình không cung cấp mã giảm giá.', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sao chép mã', exact: true })).toHaveCount(0); await noOverflow(page);
});
test('unavailable voucher cannot be copied', async ({ page }) => {
  await fixture(page, { available: false }); await page.goto('/uu-dai/p1');
  await expect(page.getByRole('button', { name: 'Mã hiện không khả dụng' })).toBeDisabled();
});
test('unavailable program has a clear return path and no purchase CTA', async ({ page }) => {
  await fixture(page, { missing: true }); await page.goto('/uu-dai/p1');
  await expect(page.getByRole('heading', { name: 'Ưu đãi đã kết thúc hoặc không tồn tại' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Về ưu đãi đang có' })).toHaveAttribute('href', '/#promotions');
  await expect(page.getByRole('button', { name: 'Sao chép mã', exact: true })).toHaveCount(0);
});
test('network failure can retry without showing a false empty program', async ({ page }) => {
  const data = await fixture(page, { failure: true }); await page.goto('/uu-dai/p1');
  await expect(page.getByRole('heading', { name: 'Chưa tải được ưu đãi' })).toBeVisible();
  data.recover();
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Ưu đãi mùa picnic', exact: true })).toBeVisible();
});
test('admin content is text, never executable markup', async ({ page }) => {
  await fixture(page, { hostile: true }); await page.goto('/uu-dai/p1');
  await expect(page.locator('.promotion-paragraph').first()).toContainText('<script>');
  expect(await page.evaluate(() => (window as unknown as { BAD_PROMO?: boolean }).BAD_PROMO)).toBeUndefined();
});
test('admin saves detailed content and public page reads the same values', async ({ page }, info) => {
  const data = await fixture(page); await page.goto('/admin?muc=khuyen-mai');
  await page.getByText('Sửa khuyến mãi', { exact: true }).click();
  const edit = page.locator('details').filter({ has: page.getByText('Sửa khuyến mãi', { exact: true }) });
  await edit.getByRole('textbox', { name: 'Nội dung ưu đãi', exact: true }).fill('Nội dung đã sửa từ quản trị');
  await edit.getByRole('textbox', { name: 'Điều kiện chương trình', exact: true }).fill('Điều kiện đã sửa từ quản trị');
  await edit.getByRole('combobox', { name: 'Voucher liên kết (tùy chọn)', exact: true }).selectOption('v1');
  await edit.getByRole('button', { name: 'Lưu khuyến mãi', exact: true }).click();
  await expect(page.getByText('Đã cập nhật khuyến mãi.', { exact: true })).toBeVisible();
  expect(data.edits[0]).toMatchObject({ description: 'Nội dung đã sửa từ quản trị', terms: 'Điều kiện đã sửa từ quản trị', voucherId: 'v1' });
  await noOverflow(page);
  await page.screenshot({ path: info.outputPath('promotion-admin-local-fixture.png'), fullPage: true });
  await page.goto('/uu-dai/p1');
  await expect(page.getByText('Nội dung đã sửa từ quản trị', { exact: true })).toBeVisible();
  await expect(page.getByText('Điều kiện đã sửa từ quản trị', { exact: true })).toBeVisible(); expect(data.errors).toEqual([]);
});
test('multiple genuine sale SKUs keep original and effective prices consistent', async ({ page }, info) => {
  const data = await fixture(page); await page.goto('/san-pham');
  await expect(page.locator('.catalog-card del')).toHaveCount(6);
  for (const card of await page.locator('.catalog-card').all()) {
    await expect(card.locator('del')).toContainText('149.000');
    await expect(card.locator('.catalog-card__price')).toContainText('129.000');
  }
  await noOverflow(page); expect(data.errors).toEqual([]);
  await page.screenshot({ path: info.outputPath('promotion-catalog-sale-local-fixture.png'), fullPage: true });
});
