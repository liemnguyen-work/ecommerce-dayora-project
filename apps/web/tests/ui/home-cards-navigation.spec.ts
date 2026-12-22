// Kiểm tra thẻ sản phẩm trang chủ và vị trí mục Ba chuyến đi sau khi đóng menu hoặc tải dữ liệu chậm.

import { test, expect, type Page } from '@playwright/test';

// Dùng giao diện và ảnh thật tại local, cô lập API để không ghi giỏ/đơn trên môi trường chung.

/** Giả lập danh sách sản phẩm tải chậm trên trang chủ và ghi nhận số lần khách yêu cầu thêm giỏ. */
async function fixture(page: Page, customer = false) {
  const category = { id: 'bl', code: 'BL', name: 'Bình nước và ly', sortOrder: 1 };
  const products = Array.from({ length: 8 }, (_, i) => ({
    id: 'p' + i, slug: 'binh-' + i, name: i === 0 ? 'Bình nước cá nhân 500 ml' : 'Bình nước mang theo cho chuyến picnic ' + i,
    categoryId: category.id, category, description: 'Dữ liệu kiểm thử local', material: 'Inox', scenarios: ['PICNIC'], status: 'ACTIVE', createdAt: '2026-12-17T01:00:00Z',
    skus: [{ id: 'sku' + i, code: 'SKU' + i, color: 'Xanh', unit: 'Bình', unitQty: 1, useType: 'drink_personal', price: 149000, salePrice: i === 0 ? 129000 : null, effectivePrice: i === 0 ? 129000 : 149000, stock: 10, reserved: 0, availableStock: 10, inStock: true, status: 'ACTIVE', imageUrl: '/products/DAY-BL-001.jpg' }],
  }));
  const errors: string[] = [], writes: unknown[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/api/**', async route => {
    const req = route.request(), path = new URL(req.url()).pathname.slice(4);
    /** Trả kết quả JSON cho trình duyệt, gồm cả mã 401 khi chưa đăng nhập. */
    const reply = (value: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(value) });
    if (path === '/auth/me') return customer ? reply({ id: 'u', role: 'CUSTOMER', fullName: 'Khách local', email: 'test@example.test' }) : reply({ message: 'Guest' }, 401);
    if (path === '/cart') return reply({ items: [], warnings: [], subtotal: 0 });
    if (path === '/cart/items') { writes.push(req.postDataJSON()); return reply({ items: [{ quantity: 1 }], warnings: [], subtotal: 129000 }, 201); }
    if (path === '/categories') return reply([category]);
    if (path === '/promotions') return reply([]);
    if (path === '/products') {
      if (new URL(page.url()).pathname === '/') await new Promise(resolve => setTimeout(resolve, 1000));
      return reply({ items: products, total: products.length });
    }
    return reply({ message: 'Không có dữ liệu giả lập' }, 404);
  });
  return { errors, writes };
}

/** Bỏ qua video khi nút còn hiện để ca kiểm thử có thể thao tác ngay với trang chủ. */
async function skipIntro(page: Page) {
  await expect(page.locator('.home-opening')).toBeVisible();
  const skip = page.getByRole('button', { name: /Bỏ qua giới thiệu/ });
  if (await skip.isVisible()) await skip.click();
}

/** Đo vị trí tiêu đề trong 35 khung hình sau khi đóng menu để phát hiện hiện tượng cuộn nhảy ngược. */
async function tripsInPlace(page: Page) {
  await expect(page.locator('#site-menu')).not.toBeVisible();
  await expect(page.locator('.home-sections')).toHaveAttribute('data-anchor-ready', 'true');
  await expect.poll(() => page.locator('#trips-title').evaluate(el => Math.round(el.getBoundingClientRect().top))).toBe(96);
  const positions = await page.evaluate(async () => {
    const result: number[] = [];
    for (let i = 0; i < 35; i++) { await new Promise(requestAnimationFrame); result.push(document.getElementById('trips-title')!.getBoundingClientRect().top); }
    return result;
  });
  expect(Math.max(...positions) - Math.min(...positions)).toBeLessThan(3);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
}

test('hai khối sản phẩm có ảnh trọn vẹn, tên/giá và nút thêm đồng bộ catalog', async ({ page }, info) => {
  const f = await fixture(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/');
  for (const selector of ['#products', 'section[aria-labelledby="bestseller-title"]']) {
    const section = page.locator(selector); await expect(section.locator('.catalog-card')).toHaveCount(8);
    const card = section.locator('.catalog-card').first(); await card.scrollIntoViewIfNeeded();
    const image = card.locator('.catalog-image'); const box = await image.boundingBox();
    expect(Math.abs(box!.width - box!.height)).toBeLessThan(1);
    await expect(image.locator('img')).toHaveCSS('object-fit', 'contain');
    await expect(card.locator('.catalog-card__category')).toBeVisible();
    await expect(card.locator('h3')).toHaveCSS('font-weight', '700');
    await expect(card.locator('del')).toBeVisible();
    await expect(card.getByRole('button', { name: 'Thêm Bình nước cá nhân 500 ml vào giỏ' })).toBeVisible();
  }
  const shelf = page.locator('#products');
  await shelf.getByRole('button', { name: 'Bình nước và ly', exact: true }).click();
  await expect(shelf.locator('.home-shelf-more')).toHaveAttribute('href', '/san-pham?category=BL');
  await shelf.screenshot({ path: info.outputPath('home-product-cards-local.png') });
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden'); expect(f.errors).toEqual([]);
});

test('hover giữ nguyên ảnh/logo và nút thêm vào giỏ cập nhật đúng một lần', async ({ page }, info) => {
  const f = await fixture(page, true); await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.goto('/'); await skipIntro(page);
  const card = page.locator('#products .catalog-card').first(); await expect(card).toBeVisible();
  await card.locator('.catalog-card__link').hover(); await expect(card.locator('img')).toHaveCSS('transform', 'none');
  const add = card.getByRole('button', { name: 'Thêm Bình nước cá nhân 500 ml vào giỏ' }); await add.click();
  await expect(card.getByRole('status')).toContainText('Đã thêm vào giỏ');
  expect(f.writes).toEqual([{ skuId: 'sku0', quantity: 1 }]);
  await card.screenshot({ path: info.outputPath('home-card-add-local.png') }); expect(f.errors).toEqual([]);
});

test('menu từ catalog tới Ba chuyến đi ổn định dù API tải chậm, chọn lại và quay lịch sử', async ({ page }, info) => {
  const f = await fixture(page); await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.goto('/san-pham');
  await page.getByRole('heading', { name: 'Mang theo vừa đủ.' }).waitFor();
  await page.getByRole('button', { name: 'Mở menu', exact: true }).click();
  await page.getByRole('link', { name: 'Ba chuyến đi' }).click(); await expect(page).toHaveURL(/#trips-title$/);
  await tripsInPlace(page);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.getByRole('button', { name: 'Mở menu', exact: true }).click(); await page.getByRole('link', { name: 'Ba chuyến đi' }).click(); await tripsInPlace(page);
  await page.screenshot({ path: info.outputPath('home-trips-anchor-local.png') });
  await page.goBack(); await tripsInPlace(page); await page.goBack(); await expect(page).toHaveURL(/san-pham$/);
  await page.goForward(); await tripsInPlace(page); expect(f.errors).toEqual([]);
});

test('đang ở intro vẫn chọn được Ba chuyến đi và không bị video khóa cuộn', async ({ page }) => {
  const f = await fixture(page); await page.emulateMedia({ reducedMotion: 'no-preference' }); await page.goto('/');
  await page.getByRole('button', { name: 'Mở menu', exact: true }).click();
  await page.getByRole('link', { name: 'Ba chuyến đi' }).click(); await tripsInPlace(page);
  await expect(page.locator('.home-opening video')).toHaveCount(0);
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden'); expect(f.errors).toEqual([]);
});

test('mở trực tiếp hash và điều hướng bằng bàn phím ở chế độ giảm chuyển động', async ({ page }) => {
  const f = await fixture(page); await page.emulateMedia({ reducedMotion: 'reduce' }); await page.goto('/#trips-title'); await tripsInPlace(page);
  await page.getByRole('button', { name: 'Mở menu', exact: true }).click(); await page.keyboard.press('Escape'); await expect(page.locator('#site-menu')).not.toBeVisible();
  await tripsInPlace(page);
  await page.getByRole('button', { name: 'Mở menu', exact: true }).click();
  await page.getByRole('link', { name: 'Sản phẩm', exact: true }).last().focus(); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/san-pham$/); expect(f.errors).toEqual([]);
});
