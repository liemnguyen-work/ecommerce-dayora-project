// Kiểm tra việc bổ sung thông tin chuyến đi và giữ chỉnh sửa thủ công khi phản hồi AI bị chậm hoặc lỗi.

import { test, expect, type Page } from '@playwright/test';

const completeTrip = { scenario: 'BEACH', people: 4, budget: 800000, owned: [{ useType: 'seating', quantity: 1, capacityPeople: 4 }, { useType: 'drink_personal', quantity: 2 }], note: '' };

/** Ghi lại dữ liệu gửi cho AI và mô phỏng bộ gợi ý theo chỗ ngồi, số bình khách đã có. */
async function fixture(page: Page) {
  const requests: Array<{ path: string; body: Record<string, unknown> }> = [];
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  let result: Record<string, unknown> = completeTrip;
  let status = 201; let delay = 0;
  await page.route('**/api/**', async route => {
    const request = route.request(); const path = new URL(request.url()).pathname.slice(4);
    const body = request.postDataJSON() as Record<string, unknown> | null;
    /** Trả nội dung JSON cùng mã HTTP của từng lần phân tích hoặc điều chỉnh bộ. */
    const reply = (value: unknown, code = 200) => route.fulfill({ status: code, contentType: 'application/json', body: JSON.stringify(value) });
    if (path === '/auth/me') return reply({ message: 'Guest' }, 401);
    if (path === '/cart') return reply({ items: [], subtotal: 0, warnings: [] });
    if (path === '/kits/ai-parse') { requests.push({ path, body: body ?? {} }); const snapshot = result; const code = status; if (delay) await new Promise(resolve => setTimeout(resolve, delay)); return reply(snapshot, code); }
    if (path === '/kits/build' || path === '/kits/adjust') {
      requests.push({ path, body: body ?? {} });
      const people = body?.people as number; const owned = body?.owned as Array<{ useType: string; quantity?: number; capacityPeople?: number }>;
      const covered = owned?.find(item => item.useType === 'seating'); const capacity = (covered?.quantity ?? 0) * (covered?.capacityPeople ?? 0);
      const bottle = owned?.find(item => item.useType === 'drink_personal'); const buy = Math.max(0, people - (bottle?.quantity ?? 0));
      const lines = [{ ruleId: 'BEACH:seating', useType: 'seating', label: 'Thảm / chỗ ngồi', essential: true, kind: 'ESSENTIAL', required: people, owned: capacity, toBuy: Math.max(0, people - capacity), reason: 'Chưa chọn hạng mục này.', quantity: 0, sku: null, lineTotal: 0 },
        { ruleId: 'BEACH:drink_personal', useType: 'drink_personal', label: 'Bình nước', essential: true, kind: 'ESSENTIAL', required: people, owned: bottle?.quantity ?? 0, toBuy: buy, reason: 'Cần ' + people + ' bình, đã có ' + (bottle?.quantity ?? 0) + ', mua ' + buy + ' bình.', quantity: buy, sku: { id: 'bottle1', code: 'DAY-BL-001', product: { name: 'Bình nước thử' } }, lineTotal: buy * 100000 }];
      return reply({ complete: capacity >= people, ruleSetVersion: 1, lines, subtotal: buy * 100000, shippingFee: 30000, total: buy * 100000 + 30000, overBudget: false, overBy: 0, warnings: [] }, 201);
    }
    return reply({ message: 'Unexpected route ' + path }, 404);
  });
  // respond đặt nội dung, mã HTTP và độ trễ cho các lần phân tích tiếp theo.
  return { requests, errors, respond: (value: Record<string, unknown>, code = 201, ms = 0) => { result = value; status = code; delay = ms; } };
}

/** Nhập mô tả và gửi qua nút Điền giúp tôi để kiểm tra phản hồi như khi khách thao tác. */
async function prompt(page: Page, text: string) {
  await page.getByLabel('Kể mình nghe kế hoạch của bạn').fill(text);
  await page.getByRole('button', { name: 'Điền giúp tôi', exact: true }).click();
}

/** Kiểm tra bố cục tạo bộ không gây cuộn ngang trên màn hình đang thử. */
async function noOverflow(page: Page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true); }

test('summary, owned coverage, follow-up context and edit controls', async ({ page }, info) => {
  const data = await fixture(page); await page.goto('/tao-bo');
  await prompt(page, '4 người đi biển, 800k, có 1 thảm đủ 4 người và 2 bình');
  const summary = page.getByRole('region', { name: 'Thông tin chuyến đi đã hiểu' });
  await expect(page.getByRole('button', { name: 'Xem thông tin đã hiểu' })).toHaveAttribute('aria-expanded', 'false');
  await page.getByRole('button', { name: 'Xem thông tin đã hiểu' }).click();
  await expect(summary).toContainText('800.000 đ'); await expect(page.getByRole('heading', { name: 'Đã mang đủ', exact: true })).toBeVisible();
  await expect(page.getByText('Không cần mua thêm.', { exact: false })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Gợi ý cho chuyến đi', exact: true })).toHaveAttribute('aria-busy', 'false');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath('kit-ai-summary-local-mock.png'), fullPage: true });
  await summary.screenshot({ path: info.outputPath('kit-ai-summary-detail-local-mock.png') });
  data.respond({ ...completeTrip, people: 6 }); await prompt(page, 'Đổi thành 6 người, giữ nguyên ngân sách');
  await expect(page.getByLabel('Số người', { exact: true })).toHaveValue('6'); await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('800000');
  await expect(page.getByLabel('Kể mình nghe kế hoạch của bạn')).toHaveValue('');
  const parses = data.requests.filter(item => item.path === '/kits/ai-parse');
  expect(parses[1].body.context).toEqual({ scenario: 'BEACH', people: 4, budget: 800000, owned: completeTrip.owned });
  await summary.getByRole('button', { name: 'Chỉnh ngân sách' }).click(); await expect(page.getByLabel('Ngân sách (đồng)')).toBeFocused();
  await noOverflow(page); expect(data.errors).toEqual([]);
});

test('missing people is clarified without another AI call', async ({ page }) => {
  const data = await fixture(page); data.respond({ ...completeTrip, people: null, budget: 500000, owned: [] });
  await page.goto('/tao-bo'); await prompt(page, 'Picnic 500k, chưa chốt số người');
  await expect(page.getByLabel('Số người', { exact: true })).toHaveValue('');
  const followup = page.getByRole('region', { name: 'Bổ sung thông tin chuyến đi' });
  await followup.getByRole('button', { name: '4', exact: true }).click();
  await expect(page.getByLabel('Số người', { exact: true })).toHaveValue('4');
  await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('500000');
  expect(data.requests.filter(item => item.path === '/kits/ai-parse')).toHaveLength(1);
  await noOverflow(page); expect(data.errors).toEqual([]);
});

test('missing scenario and mat quantity/capacity ask separately, never build partial data', async ({ page }, info) => {
  const data = await fixture(page); data.respond({ scenario: null, people: 4, budget: 800000, owned: [{ useType: 'seating' }], note: '' });
  await page.goto('/tao-bo'); await prompt(page, '4 người, 800k, có thảm');
  const followup = page.getByRole('region', { name: 'Bổ sung thông tin chuyến đi' });
  await expect(followup).toContainText('Bạn muốn đi đâu?');
  await page.screenshot({ path: info.outputPath('kit-ai-clarify-local-mock.png'), fullPage: true });
  const initialCount = data.requests.filter(item => item.path === '/kits/build').length;
  await followup.getByRole('button', { name: 'Đi biển trong ngày', exact: true }).click();
  await page.getByLabel('Bạn mang sẵn bao nhiêu thảm picnic?').fill('1');
  await page.getByLabel('Bạn mang sẵn bao nhiêu thảm picnic?').press('Enter');
  expect(data.requests.filter(item => item.path === '/kits/build')).toHaveLength(initialCount);
  await page.getByLabel('Mỗi thảm bạn mang đủ chỗ cho bao nhiêu người?').fill('4');
  await page.getByLabel('Mỗi thảm bạn mang đủ chỗ cho bao nhiêu người?').press('Enter');
  await expect(page.getByRole('heading', { name: 'Đã mang đủ', exact: true })).toBeVisible();
  expect(data.requests.filter(item => item.path === '/kits/ai-parse')).toHaveLength(1); await noOverflow(page);
});

test('failure retains the old trip and allows direct form edits', async ({ page }) => {
  const data = await fixture(page); await page.goto('/tao-bo'); await prompt(page, '4 người đi biển 800k, có thảm và 2 bình');
  await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('800000');
  data.respond({ message: 'Unavailable' }, 503); await prompt(page, 'Đổi 6 người');
  await expect(page.locator('#kit-ai-error')).toContainText('Thông tin cũ vẫn được giữ');
  await expect(page.getByLabel('Số người', { exact: true })).toHaveValue('4'); await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('800000');
  await page.getByLabel('Ngân sách (đồng)').fill('700000'); await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('700000');
  expect(data.errors).toEqual([]);
});

test('reset cancels pending AI and clears all trip data', async ({ page }) => {
  const data = await fixture(page); await page.goto('/tao-bo'); await prompt(page, '4 người đi biển 800k');
  await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('800000');
  data.respond({ ...completeTrip, people: 6 }, 201, 700); await prompt(page, 'Đổi 6 người');
  await page.getByRole('button', { name: 'Xem thông tin đã hiểu' }).click();
  await page.getByRole('button', { name: 'Làm mới', exact: true }).click();
  await expect(page.getByLabel('Số người', { exact: true })).toHaveValue(''); await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('');
  await expect(page.getByRole('region', { name: 'Thông tin chuyến đi đã hiểu' })).toHaveCount(0);
  await expect(page.getByLabel('Kể mình nghe kế hoạch của bạn')).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Điền giúp tôi', exact: true })).toBeEnabled();
  expect(data.errors).toEqual([]);
});

test('manual edit during a slow request wins over the old AI response', async ({ page }) => {
  const data = await fixture(page); await page.goto('/tao-bo'); await prompt(page, '4 người đi biển 800k');
  await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('800000');
  data.respond({ ...completeTrip, people: 6 }, 201, 700); await prompt(page, 'Đổi 6 người');
  await page.getByLabel('Ngân sách (đồng)').fill('600000');
  await expect(page.getByRole('button', { name: 'Điền giúp tôi', exact: true })).toBeEnabled();
  await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('600000'); await expect(page.getByLabel('Số người', { exact: true })).toHaveValue('4');
  expect(data.errors).toEqual([]);
});

test('initial URL description is not discarded by the automatic initial build', async ({ page }) => {
  const data = await fixture(page); data.respond(completeTrip, 201, 700);
  await page.goto('/tao-bo?mo-ta=' + encodeURIComponent('4 người đi biển 800k, có thảm và 2 bình'));
  await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('800000'); await expect(page.getByLabel('Số người', { exact: true })).toHaveValue('4');
  expect(data.requests.filter(item => item.path === '/kits/ai-parse')).toHaveLength(1); expect(data.errors).toEqual([]);
});

test('malformed AI snapshot never replaces a valid trip', async ({ page }) => {
  const data = await fixture(page); await page.goto('/tao-bo'); await prompt(page, '4 người đi biển 800k');
  await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('800000');
  data.respond({ ...completeTrip, owned: [{ useType: 'speaker', quantity: 1 }] }); await prompt(page, 'Thêm loa');
  await expect(page.locator('#kit-ai-error')).toBeVisible(); await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('800000'); expect(data.errors).toEqual([]);
});

test('clarification rejects invalid numeric answers and preserves known values', async ({ page }) => {
  const data = await fixture(page); data.respond({ ...completeTrip, people: null, owned: [] });
  await page.goto('/tao-bo'); await prompt(page, 'Đi biển 800k, chưa chốt số người');
  await page.getByLabel('Chuyến đi có bao nhiêu người?').fill('9');
  await page.getByLabel('Chuyến đi có bao nhiêu người?').press('Enter');
  await expect(page.getByText('Nhập số nguyên từ 1 đến 8.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Số người', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('800000');
  expect(data.requests.filter(item => item.path === '/kits/ai-parse')).toHaveLength(1); await noOverflow(page);
});


test('reference layout keeps the assistant inside the left form and totals alongside results', async ({ page }, info) => {
  const data = await fixture(page); await page.goto('/tao-bo');
  await expect(page.getByRole('heading', { level: 1, name: 'Tạo bộ cho chuyến đi' })).toBeVisible();
  await expect(page.locator('.kit-input-column .kit-ai-bar')).toBeVisible();
  await expect(page.locator('.kit-builder-grid > .kit-ai-bar')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /4. Đồ mang sẵn/ })).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('#kit-owned-fields')).toBeHidden();
  await expect(page.locator('.kit-summary')).toBeVisible();
  const left = await page.locator('.kit-input-column').boundingBox();
  const center = await page.locator('.kit-results-main').boundingBox();
  const right = await page.locator('.kit-summary').boundingBox();
  if (info.project.name.startsWith('desktop')) {
    expect(left!.x + left!.width).toBeLessThan(center!.x);
    expect(center!.x + center!.width).toBeLessThan(right!.x);
    expect(Math.abs(left!.y - center!.y)).toBeLessThan(3);
    expect(Math.abs(left!.y - right!.y)).toBeLessThan(3);
  } else {
    expect(center!.y).toBeGreaterThan(left!.y + left!.height - 1);
    expect(right!.y).toBeGreaterThan(center!.y + center!.height - 1);
  }
  await noOverflow(page); expect(data.errors).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath('kit-reference-initial-local-mock.png'), fullPage: true });
});

test('collapsed owned form reopens from the summary and keeps existing values', async ({ page }) => {
  const data = await fixture(page); await page.goto('/tao-bo');
  await prompt(page, '4 người đi biển, 800k, có 1 thảm đủ 4 người và 2 bình');
  await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('800000');
  await page.getByRole('button', { name: 'Xem thông tin đã hiểu' }).click();
  await page.getByRole('button', { name: 'Chỉnh đồ mang sẵn', exact: true }).click();
  await expect(page.locator('#kit-owned-fields')).toBeVisible();
  await expect(page.getByLabel('Số lượng thảm picnic đã có')).toHaveValue('1');
  await expect(page.getByLabel('Mỗi thảm đủ chỗ cho bao nhiêu người?')).toHaveValue('4');
  await expect(page.locator('#kit-owned-input')).toBeFocused();
  await page.getByRole('button', { name: /4. Đồ mang sẵn/ }).click();
  await expect(page.locator('#kit-owned-fields')).toBeHidden();
  await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('800000');
  expect(data.requests.filter(item => item.path === '/kits/ai-parse')).toHaveLength(1);
});

test('swap choices have thumbnails, current marker and can collapse without changing the kit', async ({ page }) => {
  const data = await fixture(page);
  await page.route('**/api/kits/options?**', route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([
    { id: 'bottle1', code: 'DAY-BL-001', name: 'Bình nước thử', price: 100000, capacityPeople: null, unit: 'Bình', unitQty: 1, availableStock: 100 },
    { id: 'bottle2', code: 'DAY-BL-002', name: 'Bình nước 750 ml', price: 150000, capacityPeople: null, unit: 'Bình', unitQty: 1, availableStock: 80 },
  ]) }));
  await page.goto('/tao-bo'); await prompt(page, '4 người đi biển 800k');
  const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Bình nước thử', exact: true }) });
  await expect(card.getByRole('button', { name: 'Đổi món khác', exact: true })).toBeEnabled();
  await card.getByRole('button', { name: 'Đổi món khác', exact: true }).click();
  await expect(card.getByRole('button', { name: /Bình nước thử.*Đang chọn/ })).toBeDisabled();
  await expect(card.getByRole('button', { name: /Bình nước 750 ml/ })).toBeEnabled();
  await expect(card.locator('.kit-line-option img')).toHaveCount(2);
  await card.getByRole('button', { name: 'Đóng lựa chọn', exact: true }).click();
  await expect(card.locator('.kit-line-option')).toHaveCount(0);
  expect(data.requests.filter(item => item.path === '/kits/adjust')).toHaveLength(0); await noOverflow(page);
});

test('AI card matches the supplied sample before and after a request', async ({ page }, info) => {
  const data = await fixture(page); await page.goto('/tao-bo');
  const card = page.locator('.kit-ai-bar');
  const field = page.getByLabel('Kể mình nghe kế hoạch của bạn');
  const placeholder = 'Ví dụ: 5 người đi biển Chủ nhật, tầm 800k, đã có 1 thảm 4 người';
  /** Đối chiếu nhãn, hướng dẫn và nút gửi trước khi hỏi, sau khi nhận kết quả và sau khi làm mới. */
  const verifyCard = async () => {
    await expect(card.locator('label')).toHaveText('Kể chuyến đi của bạn');
    const label = card.locator('label');
    expect(await label.evaluate(element => element.getBoundingClientRect().height <= parseFloat(getComputedStyle(element).lineHeight) + 1)).toBe(true);
    await expect(field).toHaveAttribute('placeholder', placeholder);
    await expect(card.locator('#kit-ai-hint')).toHaveText('Không nhập tên, số điện thoại hay địa chỉ. AI chỉ chỉnh form và bộ bên dưới, bạn vẫn chỉnh tay được.');
    await expect(card.getByRole('button')).toHaveCount(1);
    await expect(card.getByRole('button', { name: 'Điền giúp tôi', exact: true })).toBeEnabled();
    await expect(card.locator('.kit-ai-tools, .kit-ai-reset, .kit-ai-status')).toHaveCount(0);
  };
  await verifyCard();
  await card.screenshot({ path: info.outputPath('ai-card-initial-local-mock.png') });
  await card.getByRole('button', { name: 'Điền giúp tôi', exact: true }).click();
  await expect(card.getByRole('alert')).toHaveText('Mô tả ít nhất 3 ký tự.');
  expect(data.requests.filter(item => item.path === '/kits/ai-parse')).toHaveLength(0);
  await prompt(page, '4 người đi biển, 800k, có thảm và 2 bình');
  await expect(page.getByLabel('Ngân sách (đồng)')).toHaveValue('800000');
  await expect(page.getByRole('heading', { name: 'Đã mang đủ', exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Gợi ý cho chuyến đi', exact: true })).toHaveAttribute('aria-busy', 'false');
  await verifyCard();
  await expect(card.getByRole('alert')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Làm mới', exact: true })).toBeHidden();
  await card.screenshot({ path: info.outputPath('ai-card-after-local-mock.png') });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: info.outputPath('ai-card-page-local-mock.png'), fullPage: true });
  await page.getByRole('button', { name: 'Xem thông tin đã hiểu' }).click();
  await expect(page.getByRole('button', { name: 'Làm mới', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Làm mới', exact: true }).click();
  await verifyCard(); await expect(field).toHaveValue('');
  await expect(page.getByLabel('Số người', { exact: true })).toHaveValue('');
  await noOverflow(page); expect(data.errors).toEqual([]);
});
