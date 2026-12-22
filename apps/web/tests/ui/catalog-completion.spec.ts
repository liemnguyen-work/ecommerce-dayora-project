// Kiểm tra quản trị sản phẩm, biến thể và nhóm hàng cùng thao tác thêm món gợi ý vào giỏ đã có bộ.

import { test, expect, type Page } from '@playwright/test';

// Chạy giao diện React thật với API giả lập cục bộ theo từng ca, tách biệt với minh chứng triển khai và database.
const category = { id: 'c1', name: 'Đồ picnic thử', code: 'picnic-test', sortOrder: 0 };
/** Tạo biến thể có giá giảm và ba đơn vị khả dụng sau khi trừ hai đơn vị đang giữ. */
const sku = (id: string) => ({ id, code: 'DAY-TM-001', color: 'Xanh', unit: 'cái', unitQty: 1, useType: 'seating', capacityPeople: 4, price: 89000, salePrice: 79000, effectivePrice: 79000, stock: 5, reserved: 2, availableStock: 3, inStock: true, imageUrl: null, status: 'ACTIVE' });
/** Tạo sản phẩm thử có một biến thể để phân biệt với trường hợp cần chọn giữa nhiều biến thể. */
const product = (id: string, name: string) => ({ id, name, slug: id, categoryId: 'c1', category, description: 'Dữ liệu giả cho test local', guide: 'Dùng ngoài trời', material: 'Vải', scenarios: ['PICNIC'], status: 'ACTIVE', isFeatured: false, createdAt: '2026-12-13T00:00:00Z', minPrice: 79000, skus: [sku(id + '-sku')] });

/** Giả lập danh mục và giỏ theo vai trò, ghi lại các lần lưu và tính lại đơn để phát hiện yêu cầu thừa. */
async function fixture(page: Page, options: { recommendation?: 'error' | 'empty' | 'slow'; addError?: boolean; categoryError?: number; createError?: boolean | 400; createDelay?: boolean; role?: 'ADMIN' | 'CUSTOMER' | 'GUEST' } = {}) {
  const products = [product('mat', 'Thảm picnic thử')];
  const suggestions = [product('bottle', 'Bình nước thử'), { ...product('cup', 'Ly hai biến thể'), skus: [sku('cup-blue'), sku('cup-green')] }];
  const categories = [category, { id: 'c2', name: 'Nhóm rỗng thử', code: 'empty', sortOrder: 1 }];
  const cart = { items: [{ id: 'line1', sku: { ...sku('mat-sku'), product: products[0] }, quantity: 1, kitGroupId: 'KIT-LOCAL', ruleSetVersion: 2, kitSnapshot: { scenario: 'PICNIC' }, lineTotal: 79000 }], subtotal: 79000, warnings: [] };
  const writes: { path: string; method: string; body: Record<string, unknown> }[] = [];
  const previews: Record<string, unknown>[] = [];
  const browserErrors: string[] = [];
  page.on('pageerror', err => browserErrors.push(err.message));
  await page.addInitScript(() => sessionStorage.setItem('dayora:voucher', 'DAYORA10'));
  await page.route('**/api/**', async route => {
    const req = route.request(); const path = new URL(req.url()).pathname.slice(4); const method = req.method();
    const body = req.postDataJSON() as Record<string, unknown> | null;
    if (method !== 'GET') writes.push({ path, method, body: body ?? {} });
    /** Trả dữ liệu JSON cùng mã HTTP do từng tình huống quản trị hoặc mua hàng quy định. */
    const reply = (data: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
    if (path === '/auth/me') return options.role === 'GUEST' ? reply({ message: 'Guest' }, 401) : reply({ id: 'u1', email: 'local@example.test', fullName: 'Kiểm thử local', role: options.role ?? 'ADMIN' });
    if (path === '/admin/categories' && method === 'GET') return reply(categories);
    if (path.startsWith('/admin/categories/') && method === 'DELETE') {
      if (options.categoryError) return reply({ message: options.categoryError === 409 ? 'Nhóm hàng còn sản phẩm, không thể xóa.' : 'Nhóm hàng không còn tồn tại.' }, options.categoryError);
      const index = categories.findIndex(c => c.id === path.split('/').pop()); if (index >= 0) categories.splice(index, 1);
      return reply({ id: 'c2' });
    }
    if (path === '/admin/products' && method === 'GET') return reply(products);
    if (path === '/admin/products' && method === 'POST') {
      if (options.createError === 400) return reply({ message: 'Dữ liệu tham chiếu nhóm hàng không hợp lệ' }, 400);
      if (options.createError) return reply({ message: 'Slug sản phẩm đã tồn tại' }, 409);
      if (options.createDelay) await new Promise(resolve => setTimeout(resolve, 600));
      const created = { ...product('created', String(body!.name)), ...body, skus: [] } as typeof products[number]; products.push(created); return reply(created, 201);
    }
    if (path.startsWith('/admin/products/') && method === 'PATCH') {
      const id = path.split('/')[3]; const p = products.find(item => item.id === id)!;
      Object.assign(p, path.endsWith('/hide') ? { status: 'INACTIVE' } : body); return reply(p);
    }
    if (path === '/admin/skus' && method === 'POST') {
      const p = products.find(item => item.id === body!.productId)!; const s = { ...sku('created-sku'), ...body } as ReturnType<typeof sku>;
      p.skus.push(s); return reply(s, 201);
    }
    if (path === '/cart') return reply(cart);
    if (path === '/cart/recommendations') {
      if (options.recommendation === 'slow') await new Promise(resolve => setTimeout(resolve, 700));
      if (options.recommendation === 'error') return reply({ message: 'Local test failure' }, 503);
      return reply({ items: options.recommendation === 'empty' ? [] : suggestions.filter(p => !cart.items.some(i => i.sku.product.id === p.id)) });
    }
    if (path === '/cart/items' && method === 'POST') {
      if (options.addError) return reply({ message: 'Số lượng vượt quá tồn kho khả dụng' }, 400);
      const p = suggestions.find(item => item.skus.some(s => s.id === body!.skuId))!;
      cart.items.push({ ...cart.items[0], id: 'added', sku: { ...p.skus[0], product: p }, kitGroupId: 'SINGLE', ruleSetVersion: null as unknown as number, kitSnapshot: null as unknown as { scenario: string } });
      cart.subtotal += 79000; return reply(cart, 201);
    }
    if (path === '/orders/preview') {
      previews.push(body ?? {}); return reply({ subtotal: cart.subtotal, saleDiscount: 10000 * cart.items.length, voucher: { valid: true, code: 'DAYORA10', percentOff: 10, discount: cart.subtotal / 10 }, shippingFee: 20000, shippingIsEstimate: true, total: cart.subtotal * .9 + 20000, warnings: [] });
    }
    if (path === '/categories') return reply([category]);
    if (path === '/products') return reply({ items: suggestions, total: suggestions.length });
    if (path.endsWith('/reviews')) return reply({ items: [], total: 0, page: 1, totalPages: 0, average: 0 });
    if (path.startsWith('/products/')) return reply({ ...suggestions[0], related: [suggestions[1]] });
    if (path.startsWith('/promotions')) return reply([]);
    return reply({ message: 'Unexpected local stub endpoint: ' + path }, 404);
  });
  return { products, cart, writes, previews, browserErrors };
}

/** Kiểm tra nội dung vừa chiều ngang màn hình, cho phép sai số làm tròn một điểm ảnh. */
async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
}

test('admin create, no SKU, create SKU, edit, hide/reactivate', async ({ page }, info) => {
  const data = await fixture(page);
  await page.goto('/admin?muc=san-pham');
  const editor = page.getByRole('region', { name: 'Tạo sản phẩm', exact: true });
  await editor.getByLabel('Tên sản phẩm').fill('Sản phẩm mới local'); await editor.getByLabel('Slug', { exact: true }).fill('san-pham-moi');
  await editor.getByLabel('Nhóm hàng', { exact: true }).selectOption('c1'); await editor.getByLabel('Mô tả').fill('Mô tả mới');
  await editor.getByLabel('PICNIC', { exact: true }).check(); await editor.getByRole('button', { name: 'Tạo sản phẩm', exact: true }).click();
  await expect(editor.getByRole('status')).toContainText('Chưa có SKU');
  await expect(page.getByText('Chưa có SKU.', { exact: true })).toBeVisible();
  const skuForm = page.getByRole('region', { name: 'Tạo SKU cho sản phẩm' });
  await expect(skuForm.getByLabel('Sản phẩm', { exact: true })).toHaveValue('created');
  await skuForm.getByLabel('Mã SKU').fill('DAY-TM-002'); await skuForm.getByLabel('Màu', { exact: true }).fill('Xanh');
  await skuForm.getByLabel('Đơn vị').fill('cái'); await skuForm.getByLabel('Công dụng').selectOption('seating');
  await skuForm.getByLabel('Giá (đ)', { exact: true }).fill('89000'); await skuForm.getByLabel('Tồn kho', { exact: true }).fill('10');
  await skuForm.getByRole('button', { name: 'Tạo SKU', exact: true }).click(); await expect(page.getByText('Đã tạo SKU DAY-TM-002.')).toBeVisible();
  await page.getByRole('button', { name: 'Sửa thông tin Sản phẩm mới local' }).click();
  const edit = page.getByRole('region', { name: 'Sửa Sản phẩm mới local', exact: true });
  await expect(edit.getByLabel('Nhóm hàng', { exact: true })).toHaveValue('c1');
  await edit.getByLabel('Tên sản phẩm').fill('Sản phẩm đã sửa local');
  await edit.getByRole('button', { name: 'Lưu thông tin sản phẩm' }).click();
  await expect(edit.getByRole('status')).toContainText('Đã cập nhật');
  await page.getByRole('button', { name: 'Ẩn Sản phẩm đã sửa local', exact: true }).click();
  await page.getByRole('button', { name: 'Hiện lại Sản phẩm đã sửa local', exact: true }).click();
  expect(data.products.find(p => p.id === 'created')?.status).toBe('ACTIVE');
  await noOverflow(page); expect(data.browserErrors).toEqual([]);
  await page.screenshot({ path: info.outputPath('admin-created-edited-local-mock.png'), fullPage: true });
});

test('failed create preserves entered data and shows duplicate slug', async ({ page }, info) => {
  const data = await fixture(page, { createError: true }); await page.goto('/admin?muc=san-pham');
  const editor = page.getByRole('region', { name: 'Tạo sản phẩm', exact: true });
  await editor.getByLabel('Tên sản phẩm').fill('Giữ nội dung này'); await editor.getByLabel('Slug', { exact: true }).fill('duplicate');
  await editor.getByLabel('Nhóm hàng', { exact: true }).selectOption('c1');
  await editor.getByRole('button', { name: 'Tạo sản phẩm', exact: true }).dblclick();
  await expect(editor.getByRole('alert')).toContainText('đã tồn tại'); await expect(editor.getByLabel('Tên sản phẩm')).toHaveValue('Giữ nội dung này');
  expect(data.products).toHaveLength(1); await noOverflow(page); expect(data.browserErrors).toEqual([]);
  await page.screenshot({ path: info.outputPath('admin-error-local-mock.png'), fullPage: true });
});

test('required inputs and pending save prevent duplicate submissions', async ({ page }) => {
  const data = await fixture(page, { createDelay: true }); await page.goto('/admin?muc=san-pham');
  const editor = page.getByRole('region', { name: 'Tạo sản phẩm', exact: true });
  await expect(editor.getByRole('button', { name: 'Tạo sản phẩm', exact: true })).toBeEnabled();
  await editor.getByRole('button', { name: 'Tạo sản phẩm', exact: true }).click();
  expect(data.writes).toHaveLength(0);
  await editor.getByLabel('Tên sản phẩm').fill('Một lần'); await editor.getByLabel('Slug', { exact: true }).fill('mot-lan');
  await editor.getByLabel('Nhóm hàng', { exact: true }).selectOption('c1');
  await editor.getByRole('button', { name: 'Tạo sản phẩm', exact: true }).dblclick();
  await expect(editor.getByRole('button', { name: 'Đang lưu…' })).toBeDisabled();
  await expect(editor.getByRole('status')).toContainText('Đã tạo sản phẩm');
  expect(data.writes.filter(w => w.path === '/admin/products')).toHaveLength(1);
});

test('stale category error preserves product form data', async ({ page }) => {
  const data = await fixture(page, { createError: 400 }); await page.goto('/admin?muc=san-pham');
  const editor = page.getByRole('region', { name: 'Tạo sản phẩm', exact: true });
  await editor.getByLabel('Tên sản phẩm').fill('Giữ khi nhóm bị xóa'); await editor.getByLabel('Slug', { exact: true }).fill('nhom-bi-xoa');
  await editor.getByLabel('Nhóm hàng', { exact: true }).selectOption('c1');
  await editor.getByRole('button', { name: 'Tạo sản phẩm', exact: true }).click();
  await expect(editor.getByRole('alert')).toContainText('nhóm hàng không hợp lệ');
  await expect(editor.getByLabel('Tên sản phẩm')).toHaveValue('Giữ khi nhóm bị xóa'); expect(data.products).toHaveLength(1);
});

test('category confirmation supports keyboard cancel/focus and empty delete', async ({ page }, info) => {
  const data = await fixture(page); await page.goto('/admin?muc=san-pham');
  const trigger = page.getByRole('button', { name: 'Xóa nhóm Nhóm rỗng thử', exact: true });
  await trigger.focus(); await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible(); await expect(dialog.getByRole('button', { name: 'Giữ lại' })).toBeFocused();
  await page.keyboard.press('Escape'); await expect(dialog).not.toBeVisible(); await expect(trigger).toBeFocused();
  expect(data.writes).toHaveLength(0); await trigger.click();
  await page.screenshot({ path: info.outputPath('category-confirm-local-mock.png'), fullPage: true });
  await dialog.getByRole('button', { name: 'Xác nhận xóa nhóm' }).click(); await expect(trigger).toHaveCount(0);
  await expect(page.getByText('Đã xóa nhóm hàng.', { exact: true })).toBeVisible(); await noOverflow(page); expect(data.browserErrors).toEqual([]);
});

for (const status of [404, 409]) test(`category deletion ${status} retains dialog and explains failure`, async ({ page }) => {
  const data = await fixture(page, { categoryError: status }); await page.goto('/admin?muc=san-pham');
  await page.getByRole('button', { name: 'Xóa nhóm Nhóm rỗng thử', exact: true }).click();
  const dialog = page.getByRole('dialog'); await dialog.getByRole('button', { name: 'Xác nhận xóa nhóm' }).click();
  await expect(dialog.getByRole('alert')).toContainText(status === 409 ? 'còn sản phẩm' : 'không còn tồn tại');
  await expect(dialog).toBeVisible(); expect(data.products).toHaveLength(1); expect(data.browserErrors).toEqual([]);
});

for (const role of ['GUEST', 'CUSTOMER'] as const) test(`admin UI denies ${role} without mounting editors`, async ({ page }) => {
  const data = await fixture(page, { role }); await page.goto('/admin?muc=san-pham');
  await expect(page.getByText('Chỉ tài khoản quản trị mới truy cập được trang này.')).toBeVisible(); expect(data.writes).toHaveLength(0);
  await expect(page.getByRole('region', { name: 'Tạo sản phẩm', exact: true })).toHaveCount(0);
});

test('recommendations add a SINGLE line, refresh voucher/total and retain Kit', async ({ page }, info) => {
  const data = await fixture(page); await page.goto('/gio-hang');
  const recs = page.getByRole('region', { name: 'Có thể bạn cần thêm' });
  await expect(recs.locator('.catalog-card')).toHaveCount(2); await expect(recs.getByText('Giảm 11%')).toHaveCount(2);
  await page.screenshot({ path: info.outputPath('cart-recommendations-local-mock.png'), fullPage: true });
  await recs.getByRole('button', { name: 'Thêm Bình nước thử vào giỏ' }).click();
  await expect(recs.locator('.catalog-card')).toHaveCount(1);
  expect(data.writes.find(w => w.path === '/cart/items')?.body).toEqual({ skuId: 'bottle-sku', quantity: 1, onlyIfProductAbsent: true });
  expect(data.cart.items[0]).toMatchObject({ kitGroupId: 'KIT-LOCAL', ruleSetVersion: 2, kitSnapshot: { scenario: 'PICNIC' } });
  expect(data.cart.items[1].kitGroupId).toBe('SINGLE'); expect(data.previews.at(-1)?.voucherCode).toBe('DAYORA10');
  await expect(page.locator('.cart-summary-total')).toContainText('162.200');
  expect(await page.evaluate(() => sessionStorage.getItem('dayora:voucher'))).toBe('DAYORA10');
  await noOverflow(page); expect(data.browserErrors).toEqual([]);
});

test('multiple variants navigate to detail without arbitrary cart writes', async ({ page }) => {
  const data = await fixture(page); await page.goto('/gio-hang');
  await page.getByRole('button', { name: 'Chọn biến thể Ly hai biến thể' }).click(); await expect(page).toHaveURL(/\/san-pham\/cup$/);
  expect(data.writes.filter(w => w.path === '/cart/items')).toHaveLength(0);
});

test('stock change on add shows error and leaves cart/Kit unchanged', async ({ page }) => {
  const data = await fixture(page, { addError: true }); await page.goto('/gio-hang');
  await page.getByRole('button', { name: 'Thêm Bình nước thử vào giỏ' }).click();
  await expect(page.getByText('Số lượng vượt quá tồn kho khả dụng', { exact: true })).toBeVisible(); expect(data.cart.items).toHaveLength(1);
  await expect(page.getByRole('button', { name: /^Thanh toán / })).toBeEnabled();
});

for (const mode of ['empty', 'error', 'slow'] as const) test(`recommendation ${mode} does not block checkout or clear voucher`, async ({ page }, info) => {
  const data = await fixture(page, { recommendation: mode }); await page.goto('/gio-hang');
  const recs = page.getByRole('region', { name: 'Có thể bạn cần thêm' });
  await expect(recs.getByText(mode === 'empty' ? 'Chưa có sản phẩm bổ sung phù hợp.' : mode === 'error' ? /Chưa tải được gợi ý/ : 'Đang tìm sản phẩm phù hợp…')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Thanh toán / })).toBeEnabled();
  expect(await page.evaluate(() => sessionStorage.getItem('dayora:voucher'))).toBe('DAYORA10');
  await noOverflow(page); expect(data.browserErrors).toEqual([]);
  if (mode === 'error') await page.screenshot({ path: info.outputPath('recommendation-error-local-mock.png'), fullPage: true });
});

for (const path of ['/', '/san-pham', '/san-pham/bottle']) test(`shared discount card is consistent on ${path}`, async ({ page }, info) => {
  const data = await fixture(page); await page.goto(path);
  if (path === '/') await page.getByRole('button', { name: /Bỏ qua giới thiệu/ }).click();
  await expect(page.locator('.catalog-card').first().getByText('Giảm 11%')).toBeVisible();
  const card = page.locator('.catalog-card').first(); await expect(card.locator('del')).toContainText('89.000'); await expect(card.locator('.catalog-card__price')).toContainText('79.000');
  await noOverflow(page); expect(data.browserErrors).toEqual([]);
  await card.screenshot({ path: info.outputPath('shared-card-local-mock.png') });
});
