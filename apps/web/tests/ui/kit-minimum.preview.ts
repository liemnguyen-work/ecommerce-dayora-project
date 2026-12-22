// Kiểm tra giới hạn giảm số lượng của từng món khi khách đổi sản phẩm hoặc khai báo đồ mang sẵn.

import { test, expect, type Page } from '@playwright/test';
const bottleName = 'Bình nước cá nhân 750 ml';
/** Tìm đúng thẻ món theo tiêu đề để thao tác với nút và ô số lượng của món đó. */
const card = (page: Page, name = bottleName) => page.getByRole('article').filter({ has: page.getByRole('heading', { name, exact: true }) });

/** Mở bộ picnic ba người và chờ số lượng bình đạt ba trước khi thử tăng hoặc giảm. */
async function open(page: Page) {
  await page.goto('/tao-bo?scenario=PICNIC&people=3');
  await expect(card(page).getByRole('spinbutton', { name: 'Số lượng ' + bottleName })).toHaveValue('3');
}

test.beforeEach(async ({ request }) => {
  const response = await request.get('/api/health');
  expect(await response.json()).toMatchObject({ service: 'dayora-kit-minimum-preview', externalWrites: false, realDatabase: false });
});

test('locks minimum and explains it without sending a rejected adjustment', async ({ page }, info) => {
  const adjustments: string[] = []; page.on('request', request => { if (request.url().includes('/kits/adjust')) adjustments.push(request.postData() ?? ''); });
  await open(page); const item = card(page);
  await expect(item.getByRole('button', { name: 'Giảm ' + bottleName })).toBeDisabled();
  await expect(item.getByRole('spinbutton')).toHaveAttribute('min', '3');
  await item.locator('.kit-quantity-decrease').hover();
  await expect(item.locator('.kit-quantity-decrease')).toHaveAttribute('title', /Tối thiểu 3 bình/);
  await item.locator('summary').click();
  await expect(item.locator('details p')).toContainText('Nhóm 3 người');
  await expect(item.locator('details p')).toContainText('không thể giảm xuống 2');
  await item.getByRole('button', { name: 'Giảm ' + bottleName }).click({ force: true });
  await expect(item.getByRole('spinbutton')).toHaveValue('3'); expect(adjustments).toHaveLength(0);
  await page.screenshot({ path: info.outputPath('minimum-and-reason.png'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
});

test('allows surplus to decrease back to the exact lower bound', async ({ page }) => {
  await open(page); const item = card(page); const price = await item.locator('.kit-line-purchase > strong').innerText();
  await item.getByRole('button', { name: 'Tăng ' + bottleName }).click();
  await expect(item.getByRole('spinbutton')).toHaveValue('4');
  await expect(item.getByRole('button', { name: 'Giảm ' + bottleName })).toBeEnabled();
  await item.getByRole('button', { name: 'Giảm ' + bottleName }).click();
  await expect(item.getByRole('spinbutton')).toHaveValue('3');
  await expect(item.getByRole('button', { name: 'Giảm ' + bottleName })).toBeDisabled();
  await expect(item.locator('.kit-line-purchase > strong')).toHaveText(price);
});

test('manual input below minimum is restored without an API request', async ({ page }) => {
  let requests = 0; page.on('request', request => { if (request.url().includes('/kits/adjust')) requests++; });
  await open(page); const item = card(page); const input = item.getByRole('spinbutton');
  await input.fill('2'); await input.press('Enter');
  await expect(input).toHaveValue('3'); await expect(item.getByRole('alert')).toContainText('Nhập số lượng từ 3 đến 99');
  expect(requests).toBe(0);
  await input.fill('4'); await input.press('Enter');
  await expect(item.getByRole('spinbutton')).toHaveValue('4'); expect(requests).toBe(1);
});

test('owned declaration lowers the minimum and recalculates the explanation', async ({ page }) => {
  await open(page); const item = card(page);
  await item.locator('summary').click(); await item.getByRole('button', { name: 'Khai báo đồ mang sẵn' }).click();
  await expect(page.locator('#kit-owned-fields')).toBeVisible();
  await page.getByRole('checkbox', { name: /Bình nước/ }).check();
  await expect(item.getByRole('spinbutton')).toHaveValue('2');
  await expect(item.getByRole('spinbutton')).toHaveAttribute('min', '2');
  await expect(item.getByRole('button', { name: 'Giảm ' + bottleName })).toBeDisabled();
  await item.locator('summary').click(); await expect(item.locator('details p')).toContainText('đã có 1');
});

test('shared capacity and packs use the server minimum, including after a swap', async ({ page }) => {
  await open(page);
  const mat = card(page, 'Thảm picnic gấp gọn 4 người');
  await expect(mat.getByRole('spinbutton')).toHaveAttribute('min', '1');
  await expect(card(page, 'Khăn giấy khô gói 100 tờ').getByRole('spinbutton')).toHaveAttribute('min', '1');
  await mat.getByRole('button', { name: 'Đổi món khác', exact: true }).click();
  await mat.getByRole('button', { name: /Thảm picnic gấp gọn 2 người/ }).click();
  const swapped = card(page, 'Thảm picnic gấp gọn 2 người');
  await expect(swapped.getByRole('spinbutton')).toHaveValue('2');
  await expect(swapped.getByRole('spinbutton')).toHaveAttribute('min', '2');
  await expect(swapped.getByRole('button', { name: 'Giảm Thảm picnic gấp gọn 2 người' })).toBeDisabled();
});

test('keyboard can open the explanation and minimum does not block removing an item', async ({ page }) => {
  await open(page); const item = card(page);
  await item.locator('summary').focus(); await item.locator('summary').press('Enter');
  await expect(item.locator('details')).toHaveAttribute('open', '');
  await item.getByRole('button', { name: 'Bỏ món', exact: true }).click();
  await expect(page.getByText('Chưa đủ món thiết yếu', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Đưa các món đã chọn vào giỏ', exact: true })).toBeVisible();
});
