/** Kiểm tra quy tắc R01 đến R05 về định mức, khấu trừ đồ mang sẵn, chọn SKU và điều chỉnh theo ngân sách. */

import { describe, expect, it } from 'vitest';

// Các ca được xây dựng theo TDD, mỗi ca nạp bộ tính toán riêng
// để Vitest báo rõ trường hợp nào không nạp hoặc không chạy được.
const loadEngine = async () => {
  const engine = await import('./kit-engine.js');
  // Tính tổng tiền với cùng mức phí giao 30.000 đồng để so sánh các cách chọn và đổi món.
  return { ...engine, buildKitSnapshot: (input: Parameters<typeof engine.buildKitSnapshot>[0], rules: Parameters<typeof engine.buildKitSnapshot>[1], skus: Parameters<typeof engine.buildKitSnapshot>[2]) => engine.buildKitSnapshot(input, rules, skus, { fee: 30000, freeFromValue: null }) };
};

const rules = [
  { id: 'PICNIC:drink', scenario: 'PICNIC', useType: 'drink', mode: 'personal', kind: 'ESSENTIAL', perPerson: 1 },
  { id: 'PICNIC:cup', scenario: 'PICNIC', useType: 'cup', mode: 'personal', kind: 'ESSENTIAL', perPerson: 1 },
  { id: 'PICNIC:tissue', scenario: 'PICNIC', useType: 'tissue', mode: 'personal', kind: 'ESSENTIAL', perPerson: 5 },
  { id: 'PICNIC:seating', scenario: 'PICNIC', useType: 'seating', mode: 'shared', kind: 'ESSENTIAL', perPerson: 1 },
];

/** Tạo SKU theo công dụng và cho phép thay quy cách, sức chứa hoặc lượng tồn ở từng ca. */
const sku = (id: string, useType: string, price: number, extra: Record<string, unknown> = {}) => ({
  id, code: id, useType, scenarios: ['PICNIC'], price, salePrice: null, unitQty: 1, capacityPeople: null,
  stock: 100, reserved: 0, status: 'ACTIVE', ...extra,
});
const skus = [sku('drink', 'drink', 100), sku('cup', 'cup', 100), sku('paper', 'tissue', 1000, { unitQty: 100 }), sku('seat', 'seating', 1000, { capacityPeople: 4 })];
/** Dùng chuyến picnic bốn người làm mặc định và cho phép bổ sung dữ liệu riêng của từng ca. */
const input = (people = 4, extra: Record<string, unknown> = {}) => ({ scenario: 'PICNIC', people, ...extra });
/** Tìm dòng theo công dụng và báo lỗi ngay nếu bộ kết quả thiếu dòng cần đối chiếu. */
const line = (result: { lines: Array<{ useType: string }> }, type: string) => {
  const found = result.lines.find((item) => item.useType === type);
  expect(found).toBeDefined();
  return found!;
};

describe('Kit engine R01–R05 — PRJ-P4-BD1-1', () => {
  it('khấu trừ cá nhân đúng công dụng', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const result = buildKitSnapshot(input(4, { owned: [{ useType: 'drink', quantity: 2 }, { useType: 'cup', quantity: 9 }] }), rules, skus);
    expect(line(result, 'drink')).toMatchObject({ required: 4, owned: 2, toBuy: 2 });
    expect(line(result, 'cup')).toMatchObject({ required: 4, owned: 9, toBuy: 0 });
  });

  it('khấu trừ dư không âm', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const result = buildKitSnapshot(input(1, { owned: [{ useType: 'drink', quantity: 3 }] }), rules, skus);
    expect(line(result, 'drink')).toMatchObject({ toBuy: 0, quantity: 0 });
  });

  it('làm tròn đóng gói sau khấu trừ', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const result = buildKitSnapshot(input(4, { owned: [{ useType: 'tissue', quantity: 7 }] }), rules, skus);
    expect(line(result, 'tissue')).toMatchObject({ required: 20, owned: 7, toBuy: 13, quantity: 1, lineTotal: 1000 });
  });

  it('khấu trừ sức chứa đồ dùng chung', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const result = buildKitSnapshot(input(5, { owned: [{ useType: 'seating', quantity: 1, capacityPeople: 2 }] }), rules, skus);
    expect(line(result, 'seating')).toMatchObject({ required: 5, owned: 2, toBuy: 3, quantity: 1 });
  });

  it('chọn SKU khác khi tồn bị giữ', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const candidates = [...skus.filter((s) => s.useType !== 'drink'), sku('drink', 'drink', 100, { stock: 20, reserved: 20 }), sku('backup', 'drink', 200, { stock: 20 })];
    const result = buildKitSnapshot(input(), rules, candidates);
    expect(line(result, 'drink')).toMatchObject({ sku: { id: 'backup' }, quantity: 4 });
  });

  it('chọn SKU theo tổng tiền dòng thay vì đơn giá', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const candidates = [...skus.filter((s) => s.useType !== 'drink'), sku('single', 'drink', 5000), sku('sixpack', 'drink', 24000, { unitQty: 6 })];
    const result = buildKitSnapshot(input(3), rules, candidates);
    expect(line(result, 'drink')).toMatchObject({ sku: { id: 'single' }, quantity: 3, lineTotal: 15000 });
  });

  it('thiếu thiết yếu đánh dấu chưa đầy đủ', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const result = buildKitSnapshot(input(), rules, skus.filter((s) => s.useType !== 'drink'));
    expect(result.complete).toBe(false);
    expect(line(result, 'drink')).toMatchObject({ sku: null, quantity: 0 });
    expect(result.warnings.length).toBeGreaterThan(0);
  });

  it('ngân sách bằng tổng không vượt', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const withoutBudget = buildKitSnapshot(input(1), rules, skus);
    const result = buildKitSnapshot(input(1, { budget: withoutBudget.total }), rules, skus);
    expect(result).toMatchObject({ overBudget: false, overBy: 0, total: withoutBudget.total });
  });

  it('báo vượt ngân sách không bỏ thiết yếu', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const result = buildKitSnapshot(input(1, { budget: 1 }), rules, skus);
    expect(result).toMatchObject({ overBudget: true, complete: true });
    expect(result.overBy).toBe(result.total - 1);
    expect(line(result, 'drink')).toMatchObject({ quantity: 1 });
  });

  it('thay thiếu sức chứa bị từ chối', async () => {
    const { buildKitSnapshot, KitAdjustmentError } = await loadEngine();
    const request = input(8, { lines: [{ ruleId: 'PICNIC:seating', skuId: 'seat', quantity: 1, selected: true }] });
    expect(() => buildKitSnapshot(request, rules, skus)).toThrow(KitAdjustmentError);
  });

  it.each([
    [1, 0, 1], [1, 1, 0], [1, 2, 0], [4, 0, 4], [4, 1, 3], [4, 4, 0], [8, 3, 5], [8, 9, 0],
  ])('khấu trừ bình cho %i người, đã có %i, còn %i', async (people, owned, remaining) => {
    const { buildKitSnapshot } = await loadEngine();
    const result = buildKitSnapshot(input(people, { owned: [{ useType: 'drink', quantity: owned }] }), rules, skus);
    expect(line(result, 'drink')).toMatchObject({ required: people, owned, toBuy: remaining, quantity: remaining });
  });

  it.each([
    [1, 0, 5, 1], [4, 7, 13, 1], [4, 19, 1, 1], [4, 20, 0, 0], [4, 21, 0, 0],
  ])('đóng gói khăn: %i người, có %i, thiếu %i, mua %i gói', async (people, owned, remaining, packets) => {
    const { buildKitSnapshot } = await loadEngine();
    const result = buildKitSnapshot(input(people, { owned: [{ useType: 'tissue', quantity: owned }] }), rules, skus);
    expect(line(result, 'tissue')).toMatchObject({ toBuy: remaining, quantity: packets, lineTotal: packets * 1000 });
  });

  it.each([
    [4, 0, true], [5, 1, true], [4, 1, false], [20, 20, false],
  ])('tồn drink: stock %i, reserved %i, đủ hàng %s', async (stock, reserved, enough) => {
    const { buildKitSnapshot } = await loadEngine();
    const options = [...skus.filter((s) => s.useType !== 'drink'), sku('drink', 'drink', 100, { stock, reserved })];
    const result = buildKitSnapshot(input(4), rules, options);
    if (enough) expect(line(result, 'drink')).toMatchObject({ sku: { id: 'drink' }, quantity: 4 });
    else { expect(result.complete).toBe(false); expect(line(result, 'drink')).toMatchObject({ sku: null, quantity: 0 }); }
  });

  it.each([
    [-100, true], [-1, true], [0, false], [1, false],
  ])('ngân sách chênh tổng %i: vượt %s', async (difference, overBudget) => {
    const { buildKitSnapshot } = await loadEngine();
    const baseline = buildKitSnapshot(input(1), rules, skus);
    const adjustedBudget = baseline.total + difference;
    const result = buildKitSnapshot(input(1, { budget: adjustedBudget }), rules, skus);
    expect(result.overBudget).toBe(overBudget);
    expect(result.overBy).toBe(Math.max(0, baseline.total - adjustedBudget));
    expect(result.complete).toBe(true);
  });

  it.each([
    ['thay sai công dụng bị từ chối', 'PICNIC:drink', 'seat', 1],
    ['thay vượt tồn bị từ chối', 'PICNIC:drink', 'drink', 101],
    ['thay thiếu số lượng cá nhân bị từ chối', 'PICNIC:drink', 'drink', 1],
  ])('%s', async (_name, ruleId, skuId, quantity) => {
    const { buildKitSnapshot, KitAdjustmentError } = await loadEngine();
    const request = input(4, { lines: [{ ruleId, skuId, quantity, selected: true }] });
    expect(() => buildKitSnapshot(request, rules, skus)).toThrow(KitAdjustmentError);
  });

  it('cộng các vật dụng đã có cùng công dụng', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const result = buildKitSnapshot(input(4, { owned: [{ useType: 'drink', quantity: 1 }, { useType: 'drink', quantity: 2 }] }), rules, skus);
    expect(line(result, 'drink')).toMatchObject({ owned: 3, toBuy: 1, quantity: 1 });
  });

  it('tổng tiền gồm phí giao hàng tạm tính', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const result = buildKitSnapshot(input(1), rules, skus);
    expect(result).toMatchObject({ subtotal: 2200, shippingFee: 30000, total: 32200 });
  });

  it('dùng giá sale khi so tổng tiền dòng', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const candidates = [...skus.filter((s) => s.useType !== 'drink'), sku('regular', 'drink', 100), sku('sale', 'drink', 150, { salePrice: 50 })];
    const result = buildKitSnapshot(input(4), rules, candidates);
    expect(line(result, 'drink')).toMatchObject({ sku: { id: 'sale' }, quantity: 4, lineTotal: 200 });
  });

  it('không chọn SKU đã ngừng kinh doanh', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const candidates = [...skus.filter((s) => s.useType !== 'drink'), sku('inactive', 'drink', 1, { status: 'INACTIVE' }), sku('backup', 'drink', 200)];
    const result = buildKitSnapshot(input(), rules, candidates);
    expect(line(result, 'drink')).toMatchObject({ sku: { id: 'backup' } });
  });
});
describe('PRJ-P6-BD1-3 — báo số vượt ngân sách', () => {
  it('KB-26 thay món làm tăng tổng vượt ngân sách bị từ chối đúng ruleId', async () => {
    const { buildKitSnapshot, KitAdjustmentError } = await loadEngine();

    const seatingRule = rules.find((rule) => rule.id === 'PICNIC:seating')!;
    const seatingSkus = [
      sku('seat-cheap', 'seating', 10000, { capacityPeople: 4 }),
      sku('seat-expensive', 'seating', 20000, { capacityPeople: 4 }),
    ];

    const request = input(4, {
      budget: 40000,
      lines: [
        {
          ruleId: 'PICNIC:seating',
          skuId: 'seat-cheap',
          quantity: 1,
          selected: true,
        },
      ],
      change: {
        ruleId: 'PICNIC:seating',
        skuId: 'seat-expensive',
      },
    });

    expect.assertions(2);

    try {
      buildKitSnapshot(request, [seatingRule], seatingSkus);
    } catch (error) {
      expect(error).toBeInstanceOf(KitAdjustmentError);
      expect(error).toMatchObject({
        ruleId: 'PICNIC:seating',
        overBy: 10000,
      });
    }
  });
});
describe('PRJ-P6-BD1-3 — tự tính số lượng', () => {
  it('đổi thảm và bật tùy chọn với SKU tự tính số lượng', async () => {
    const { buildKitSnapshot } = await loadEngine();

    const seatingRule = rules.find((rule) => rule.id === 'PICNIC:seating')!;
    const seatingSkus = [
      sku('seat-4', 'seating', 10000, { capacityPeople: 4 }),
      sku('seat-2', 'seating', 6000, { capacityPeople: 2 }),
    ];

    const result = buildKitSnapshot(
      input(4, {
        lines: [
          {
            ruleId: 'PICNIC:seating',
            skuId: 'seat-4',
            quantity: 1,
            selected: true,
          },
        ],
        change: {
          ruleId: 'PICNIC:seating',
          skuId: 'seat-2',
        },
      }),
      [seatingRule],
      seatingSkus,
    );

    expect(line(result, 'seating')).toMatchObject({
      sku: { id: 'seat-2' },
      quantity: 2,
      lineTotal: 12000,
    });
  });

  it('bật món tùy chọn và tự tính số lượng theo quy cách', async () => {
    const { buildKitSnapshot } = await loadEngine();

    const cupRule = {
      id: 'PICNIC:cup',
      scenario: 'PICNIC',
      useType: 'cup',
      mode: 'personal',
      kind: 'OPTIONAL',
      perPerson: 1,
    };
    const cupSkus = [sku('cup-pack', 'cup', 5000, { unitQty: 2 })];

    const result = buildKitSnapshot(
      input(4, {
        lines: [{ ruleId: 'PICNIC:cup', selected: false }],
        change: { ruleId: 'PICNIC:cup', skuId: 'cup-pack' },
      }),
      [cupRule],
      cupSkus,
    );

    expect(line(result, 'cup')).toMatchObject({
      sku: { id: 'cup-pack' },
      quantity: 2,
      lineTotal: 10000,
    });
  });
});
describe('PRJ-P6-BD1-3 — số lượng đổi SKU theo P6', () => {
  it('tự tính theo nhu cầu còn thiếu sau khi trừ đồ tự lo', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const rule = rules.find((item) => item.id === 'PICNIC:seating')!;
    const options = [sku('large', 'seating', 10000, { capacityPeople: 4 }), sku('small', 'seating', 6000, { capacityPeople: 2 })];
    const output = buildKitSnapshot(input(4, {
      owned: [{ useType: 'seating', quantity: 1, capacityPeople: 2 }],
      lines: [{ ruleId: rule.id, skuId: 'large', quantity: 1, selected: true }],
      change: { ruleId: rule.id, skuId: 'small' },
    }), [rule], options);
    expect(line(output, 'seating')).toMatchObject({ owned: 2, toBuy: 2, quantity: 1, sku: { id: 'small' } });
  });

  it('tôn trọng số lượng khách chọn và từ chối khi không đủ sức chứa', async () => {
    const { buildKitSnapshot, KitAdjustmentError } = await loadEngine();
    const rule = rules.find((item) => item.id === 'PICNIC:seating')!;
    const options = [sku('large', 'seating', 10000, { capacityPeople: 4 }), sku('small', 'seating', 6000, { capacityPeople: 2 })];
    const previous = input(4, { lines: [{ ruleId: rule.id, skuId: 'large', quantity: 1, selected: true }] });
    const output = buildKitSnapshot({ ...previous, change: { ruleId: rule.id, skuId: 'small', quantity: 3 } }, [rule], options);
    expect(line(output, 'seating')).toMatchObject({ quantity: 3, sku: { id: 'small' } });
    expect(() => buildKitSnapshot({ ...previous, change: { ruleId: rule.id, skuId: 'small', quantity: 1 } }, [rule], options)).toThrow(KitAdjustmentError);
  });
});

describe('PRJ-P6-BD1-4.1 — mặc định món tùy chọn', () => {
  it('món OPTIONAL không có adjustment thì selected=false, quantity=0, lineTotal=0', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const beachRules = [
      { id: 'BEACH:seating', scenario: 'BEACH', useType: 'seating', mode: 'shared', kind: 'ESSENTIAL', perPerson: 1 },
      { id: 'BEACH:cup', scenario: 'BEACH', useType: 'cup', mode: 'personal', kind: 'OPTIONAL', perPerson: 1 },
      { id: 'BEACH:food', scenario: 'BEACH', useType: 'food', mode: 'personal', kind: 'OPTIONAL', perPerson: 1 },
    ];
    const beachSkus = [
      sku('mat', 'seating', 100000, { scenarios: ['BEACH'], capacityPeople: 4 }),
      sku('cup', 'cup', 5000, { scenarios: ['BEACH'] }),
      sku('food', 'food', 10000, { scenarios: ['BEACH'] }),
    ];
    const base = { scenario: 'BEACH', people: 5, budget: 900000, owned: [{ useType: 'seating', quantity: 1, capacityPeople: 4 }] };
    const result = buildKitSnapshot(base, beachRules, beachSkus);
    expect(result.lines[0]).toMatchObject({ sku: { id: 'mat' }, selected: true, quantity: 1, lineTotal: 100000 });
    for (const optional of result.lines.slice(1)) {
      expect(optional).toMatchObject({ selected: false, sku: null, quantity: 0, lineTotal: 0, reason: 'Chưa chọn hạng mục này.' });
    }
    expect(result.total).toBe(130000);
    expect(result.overBudget).toBe(false);
    const adjusted = buildKitSnapshot({ ...base, lines: [{ ruleId: 'BEACH:cup', selected: true, skuId: 'cup' }] }, beachRules, beachSkus);
    expect(adjusted.lines[1]).toMatchObject({ selected: true, sku: { id: 'cup' }, quantity: 5, lineTotal: 25000 });
  });
});

describe('PRJ-P6-BD1-4.2 — nhãn công dụng', () => {
  it('trả nhãn tiếng Việt cho 7 công dụng và reason không lộ mã nội bộ', async () => {
    const { buildKitSnapshot } = await loadEngine();
    const labels: Record<string, string> = {
      seating: 'Thảm / chỗ ngồi', drink_personal: 'Bình mang nước', food_container: 'Hộp đựng đồ ăn',
      drink_cup: 'Ly uống tại chỗ', utensils: 'Dụng cụ ăn cá nhân', tissue: 'Khăn giấy', trash_bag: 'Túi thu gom rác',
    };
    const vietnameseRules = Object.keys(labels).map((useType) => ({ id: `PICNIC:${useType}`, scenario: 'PICNIC', useType, mode: useType === 'seating' ? 'shared' : 'personal', kind: 'ESSENTIAL', perPerson: 1, unit: 'người' }));
    const items = Object.keys(labels).map((useType) => sku(useType, useType, 1000, { capacityPeople: useType === 'seating' ? 4 : null, unit: 'cái' }));
    const result = buildKitSnapshot(input(4), vietnameseRules, items);
    for (const item of result.lines) {
      expect(item).toMatchObject({ label: labels[item.useType] });
      expect(item.reason).not.toMatch(/[a-z]+_[a-z]+|seating|utensils|tissue/);
    }
    expect(result.lines[0].reason).toContain('người');
    expect(result.lines[0].reason).toContain('cái');
    const missing = buildKitSnapshot(input(4), vietnameseRules, []);
    expect(missing.warnings.join(' ')).not.toMatch(/[a-z]+_[a-z]+|seating|utensils|tissue/);
    expect(missing.warnings.join(' ')).toContain('Thảm / chỗ ngồi');
  });
});
