// Kiểm tra lịch sử tư vấn theo vai trò, số dư điểm và số điểm gửi khi đặt hàng.

import { test, expect, type Page } from '@playwright/test';

// Chạy giao diện React thật với dữ liệu API giả lập. Không dùng các ca này làm minh chứng Gemini/DB thật.
/** Giả lập tài khoản, lịch sử và đơn hàng để đối chiếu yêu cầu tạo đơn sau khi khách đổi điểm. */
async function fixture(page: Page, admin = false, historyError = false) {
  const errors: string[] = [], writes: Record<string, unknown>[] = [];
  page.on('pageerror', error => errors.push(error.message));
  const sku = { id: 'sku', code: 'TEST', color: 'Xanh', price: 300000, salePrice: null, effectivePrice: 300000, availableStock: 20, inStock: true, imageUrl: null, product: { id: 'product', slug: 'product', name: 'Bộ picnic kiểm thử' } };
  const cart = { items: [{ id: 'line', sku, quantity: 1, kitGroupId: 'SINGLE', lineTotal: 300000 }], subtotal: 300000, warnings: [] };
  let failure = historyError;
  await page.route('**/api/**', async route => {
    const req = route.request(), url = new URL(req.url()), endpoint = url.pathname.slice(4);
    /** Gửi phản hồi JSON cho giao diện, gồm cả mã lỗi khi tải lịch sử thất bại. */
    const reply = (value: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(value) });
    if (endpoint === '/auth/me') return reply({ id: 'u', email: 'demo@example.test', fullName: 'Khách kiểm thử', role: admin ? 'ADMIN' : 'CUSTOMER', phone: '0900000000' });
    if (endpoint === '/me/loyalty') return reply({ balance: 3, pointValue: 1000, earnSpend: 100000, entries: [{ id: 'e1', kind: 'EARN', points: 3, orderId: 'old-order', order: { code: 'DEMO-POINTS' }, createdAt: '2026-12-17T01:00:00Z' }] });
    if (endpoint === '/me/ai-history' || endpoint === '/admin/ai-history') {
      if (failure) return reply({ message: 'Lỗi lịch sử thử nghiệm' }, 503);
      return reply([{ id: 'a1', question: '3 người picnic 600k <script>window.aiInjected=true</script>', response: { scenario: 'PICNIC', people: 3, budget: 600000 }, status: 'SUCCESS', createdAt: '2026-12-17T01:00:00Z', guestSessionId: 'guest-session-test', user: null }]);
    }
    if (endpoint === '/cart') return reply(cart);
    if (endpoint === '/orders/preview') { const body = req.postDataJSON(); return reply({ lines: cart.items, subtotal: 300000, saleDiscount: 0, voucher: null, shippingFee: 20000, shippingIsEstimate: false, total: 320000 - (body.pointsToUse ?? 0) * 1000, warnings: [], pointsUsed: body.pointsToUse ?? 0, pointsDiscount: (body.pointsToUse ?? 0) * 1000, pointsToEarn: body.pointsToUse ? 2 : 3 }); }
    if (endpoint === '/orders' && req.method() === 'POST') { writes.push(req.postDataJSON()); return reply({ id: 'created-order' }, 201); }
    if (endpoint === '/orders/created-order') return reply({ id: 'created-order', code: 'DEMO-CREATED', status: 'PENDING_PAYMENT', paymentStatus: 'UNPAID', shippingStatus: 'NOT_SHIPPED', recipientName: 'Khách kiểm thử', recipientPhone: '0900000000', address: 'Địa chỉ thử', subtotal: 300000, discount: 0, pointsUsed: 3, pointsDiscount: 3000, shippingFee: 20000, total: 317000, items: [] });
    if (endpoint === '/orders') return reply([]);
    return reply({ message: 'Không có dữ liệu giả cho route này' }, 404);
  });
  // recover tắt lỗi giả lập để kiểm tra nút thử lại trên chính trang đang mở.
  return { errors, writes, recover: () => { failure = false; } };
}

/** Kiểm tra các màn hình tài khoản, quản trị và thanh toán không tràn ngang. */
async function noOverflow(page: Page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true); }

test('tài khoản hiển thị số dư, giá trị quy đổi, lịch sử và hai tab mới', async ({ page }, info) => {
  const data = await fixture(page); await page.goto('/tai-khoan?tab=diem-thuong');
  await expect(page.getByRole('heading', { name: 'Khách hàng thân thiết' })).toBeVisible();
  await expect(page.getByText('3 điểm', { exact: true })).toBeVisible();
  await expect(page.getByText(/Tương đương 3.000/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Đơn DEMO-POINTS' })).toHaveAttribute('href', '/don-hang/old-order');
  await page.screenshot({ path: info.outputPath('points-account-local-mock.png'), fullPage: true });
  await noOverflow(page); expect(data.errors).toEqual([]);
});

test('lịch sử AI đọc được và không thực thi thẻ script trong câu hỏi', async ({ page }, info) => {
  const data = await fixture(page); await page.goto('/tai-khoan?tab=hoi-thoai-ai');
  await expect(page.getByRole('article').locator('p').filter({ hasText: 'Khách hỏi:' })).toContainText('<script>');
  await page.getByText('Kết quả AI', { exact: true }).click();
  await expect(page.getByText(/Số người: 3/)).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as Record<string, unknown>).aiInjected)).toBeUndefined();
  await page.screenshot({ path: info.outputPath('ai-account-local-mock.png'), fullPage: true });
  await noOverflow(page); expect(data.errors).toEqual([]);
});

test('lịch sử lỗi cho phép thử lại', async ({ page }) => {
  const data = await fixture(page, false, true); await page.goto('/tai-khoan?tab=hoi-thoai-ai');
  await expect(page.getByRole('alert')).toContainText('Lỗi lịch sử');
  data.recover();
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await expect(page.getByText(/Khách hỏi:/)).toBeVisible();
});

test('quản trị xem được lượt hỏi của Guest', async ({ page }, info) => {
  const data = await fixture(page, true); await page.goto('/admin?muc=lich-su-ai');
  await expect(page.getByText('Khách vãng lai - guest-se')).toBeVisible();
  await page.screenshot({ path: info.outputPath('ai-admin-local-mock.png'), fullPage: true });
  await noOverflow(page); expect(data.errors).toEqual([]);
});

test('checkout đổi điểm làm mới tổng tiền và gửi đúng điểm/tổng cho API', async ({ page }, info) => {
  const data = await fixture(page); await page.goto('/thanh-toan');
  await page.getByLabel('Địa chỉ *', { exact: true }).fill('Địa chỉ thử');
  await page.getByLabel('Tỉnh / Thành phố *').selectOption('Hồ Chí Minh');
  await page.getByLabel('Xã / Phường / Đặc khu').selectOption({ index: 1 });
  await page.getByLabel('Số điểm muốn đổi').fill('3');
  await expect(page.getByLabel('Số điểm muốn đổi')).toHaveAttribute('max', '3');
  await expect(page.getByText('Đổi điểm thân thiết (3 điểm)')).toBeVisible();
  await expect(page.locator('.checkout-summary-total')).toContainText('317.000');
  await page.screenshot({ path: info.outputPath('checkout-points-local-mock.png'), fullPage: true });
  await noOverflow(page);
  await page.getByRole('button', { name: 'Đặt hàng', exact: true }).click();
  await expect.poll(() => data.writes.length).toBe(1);
  expect(data.writes[0]).toMatchObject({ pointsToUse: 3, expectedTotal: 317000 });
  expect(data.errors).toEqual([]);
});
