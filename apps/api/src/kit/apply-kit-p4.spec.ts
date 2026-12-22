/** Đối chiếu dữ liệu với bản xem trước đã duyệt và chặn ghi nếu quản trị viên, SKU hoặc quy tắc bị thay đổi. */

import { describe, expect, it, vi } from 'vitest';
import type { Prisma } from '../generated/prisma/client.js';
import {
  applyKitP4,
  APPROVED_ADMIN_ID,
  validatePreview,
  type ApprovedPreview,
} from '../../prisma/apply-kit-p4-core.js';
import { rules } from '../../prisma/kit-rules-v1.js';

const adminId = APPROVED_ADMIN_ID;

const codes = [
  'DAY-BL-001',
  'DAY-VS-001',
  'DAY-VS-002',
  'DAY-VS-003',
  'DAY-VS-004',
];

const beforeTypes = [
  'drink_personal',
  'waste_bag',
  'cleaning',
  'cleaning',
  'waste_bag',
];

const afterTypes = [
  'drink_personal',
  'trash_bag',
  'tissue',
  'cleaning',
  'trash_bag',
];

/** Tạo bản xem trước chưa ghi dữ liệu với mã SKU, công dụng và tình huống đã được duyệt. */
function makePreview(): ApprovedPreview {
  return {
    mode: 'PREVIEW_ONLY',
    databaseWritten: false,
    skuChanges: codes.map((code, i) => ({
      id: `sku-${i}`,
      code,
      beforeUseType: beforeTypes[i],
      afterUseType: afterTypes[i],
      unchanged: {
        unit: ['Binh', 'Cuon', 'Goi', 'Khan', 'Cuon'][i],
        unitQty: [1, 20, 100, 1, 15][i],
        price: [159000, 29000, 19000, 39000, 39000][i],
        salePrice: null,
        stock: 50,
        reserved: 0,
      },
    })),
    productChanges: [0, 1].map((i) => ({
      skuCode: codes[i],
      productId: `product-${i}`,
      productName: `Product ${i}`,
      beforeScenarios: ['PICNIC', 'BEACH'],
      afterScenarios: ['PICNIC', 'BEACH', 'DATE'],
    })),
    affectedProductSkus: [0, 1].map((i) => ({
      code: codes[i],
      productId: `product-${i}`,
    })),
    proposedRuleSet: {
      version: 1,
      status: 'PUBLISHED',
      ruleCount: 21,
      rules: structuredClone(rules),
      changeLogAction: 'PUBLISH',
    },
  };
}

/** Dựng trạng thái trước cập nhật và giao dịch giả lập để thử cả trường hợp sai lệch dữ liệu. */
function fixture() {
  const preview = makePreview();

  const skus = preview.skuChanges.map((item, i) => ({
    id: item.id,
    code: item.code,
    productId: `product-${i}`,
    useType: item.beforeUseType,
    ...item.unchanged,
    status: 'ACTIVE',
    product: {
      id: `product-${i}`,
      name: `Product ${i}`,
      scenarios: ['PICNIC', 'BEACH'],
      status: 'ACTIVE',
    },
  }));

  const tx = {
    $queryRaw: vi.fn().mockResolvedValue([]),
    $executeRaw: vi.fn().mockResolvedValue(0),

    user: {
      findUnique: vi.fn().mockResolvedValue({
        id: adminId,
        role: 'ADMIN',
        isActive: true,
      }),
    },

    ruleSet: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({
        id: 'ruleset-1',
        version: 1,
        status: 'PUBLISHED',
      }),
    },

    sku: {
      findMany: vi.fn()
        .mockResolvedValueOnce(skus)
        .mockResolvedValueOnce(
          preview.affectedProductSkus,
        ),
      update: vi.fn().mockResolvedValue({}),
    },

    product: {
      update: vi.fn().mockResolvedValue({}),
    },
  };

  /** Chạy bước áp dụng với bản xem trước và mã quản trị viên của ca hiện tại. */
  const run = () =>
    applyKitP4(
      tx as unknown as Prisma.TransactionClient,
      preview,
      adminId,
    );

  /** Xác nhận không có lệnh sửa SKU, sửa sản phẩm hay tạo bộ quy tắc khi điều kiện không đạt. */
  const expectNoWrites = () => {
    expect(tx.sku.update).not.toHaveBeenCalled();
    expect(tx.product.update).not.toHaveBeenCalled();
    expect(tx.ruleSet.create).not.toHaveBeenCalled();
  };

  return {
    preview,
    skus,
    tx,
    run,
    expectNoWrites,
  };
}

describe('Kit P4 approved preview', () => {
  it('accepts the approved scope', () => {
    expect(() =>
      validatePreview(makePreview()),
    ).not.toThrow();
  });

  it('rejects an extra SKU outside the approved scope', () => {
    const preview = makePreview();

    preview.skuChanges.push({
      ...preview.skuChanges[0],
      code: 'UNAPPROVED-SKU',
    });

    expect(() =>
      validatePreview(preview),
    ).toThrow();
  });

  it('rejects modified RuleSet rules', () => {
    const preview = makePreview();

    preview.proposedRuleSet.rules = [];

    expect(() =>
      validatePreview(preview),
    ).toThrow();
  });

  it('rejects preview marked as already written', () => {
    const preview = makePreview();

    preview.databaseWritten = true;

    expect(() =>
      validatePreview(preview),
    ).toThrow();
  });
});

describe('Kit P4 apply safety', () => {

  it('rejects another active ADMIN outside the approved actor', async () => {
    const f = fixture();

    const otherAdminId =
      '00000000-0000-4000-8000-000000000002';

    f.tx.user.findUnique.mockResolvedValue({
      id: otherAdminId,
      role: 'ADMIN',
      isActive: true,
    });

    await expect(
      applyKitP4(
        f.tx as unknown as Prisma.TransactionClient,
        f.preview,
        otherAdminId,
      ),
    ).rejects.toThrow('Admin ID is not the approved actor');

    expect(f.tx.$queryRaw).not.toHaveBeenCalled();
    expect(f.tx.user.findUnique).not.toHaveBeenCalled();

    f.expectNoWrites();
  });

  it('rejects the Admin placeholder', async () => {
    const f = fixture();

    await expect(
      applyKitP4(
        f.tx as unknown as Prisma.TransactionClient,
        f.preview,
        'Admin to be approved',
      ),
    ).rejects.toThrow('UUID');

    f.expectNoWrites();
  });

  it.each([
    null,
    { id: adminId, role: 'CUSTOMER', isActive: true },
    { id: adminId, role: 'ADMIN', isActive: false },
  ])('rejects an invalid Admin: %j', async (admin) => {
    const f = fixture();

    f.tx.user.findUnique.mockResolvedValue(admin);

    await expect(f.run()).rejects.toThrow('Admin');

    f.expectNoWrites();
  });

  it.each([
    { id: 'existing', version: 1, status: 'DRAFT' },
    { id: 'existing', version: 1, status: 'PUBLISHED' },
    { id: 'existing', version: 1, status: 'ARCHIVED' },
    { id: 'existing', version: 2, status: 'PUBLISHED' },
  ])('rejects an existing RuleSet: %j', async (existing) => {
    const f = fixture();

    f.tx.ruleSet.findFirst.mockResolvedValue(existing);

    await expect(f.run()).rejects.toThrow(
      'already exists',
    );

    f.expectNoWrites();
  });

  it.each([
    ['price', 99999],
    ['salePrice', 1000],
    ['stock', 49],
    ['reserved', 1],
    ['unit', 'Other'],
    ['unitQty', 999],
  ])('rejects changed protected field %s', async (key, value) => {
    const f = fixture();

    Object.assign(f.skus[1], { [key]: value });

    await expect(f.run()).rejects.toThrow(
      'Protected SKU fields changed',
    );

    f.expectNoWrites();
  });

  it('rejects changed useType', async () => {
    const f = fixture();

    f.skus[1].useType = 'unexpected';

    await expect(f.run()).rejects.toThrow(
      'useType changed',
    );

    f.expectNoWrites();
  });

  it('rejects changed Product scenarios', async () => {
    const f = fixture();

    f.skus[0].product.scenarios = ['PICNIC'];

    await expect(f.run()).rejects.toThrow(
      'Product scenarios changed',
    );

    f.expectNoWrites();
  });

  it('rejects inactive SKU', async () => {
    const f = fixture();

    f.skus[0].status = 'INACTIVE';

    await expect(f.run()).rejects.toThrow(
      'identity or status changed',
    );

    f.expectNoWrites();
  });

  it('rejects an additional affected Product SKU', async () => {
    const f = fixture();

    f.tx.sku.findMany.mockReset()
      .mockResolvedValueOnce(f.skus)
      .mockResolvedValueOnce([
        ...f.preview.affectedProductSkus,
        {
          code: 'EXTRA-SKU',
          productId: 'product-0',
        },
      ]);

    await expect(f.run()).rejects.toThrow(
      'Affected Product SKU scope changed',
    );

    f.expectNoWrites();
  });

  it('writes exactly 3 SKUs, 2 Products and 21 rules', async () => {
    const f = fixture();

    const result = await f.run();

    expect(f.tx.sku.update.mock.calls).toEqual([
      [{
        where: { id: 'sku-1' },
        data: { useType: 'trash_bag' },
      }],
      [{
        where: { id: 'sku-2' },
        data: { useType: 'tissue' },
      }],
      [{
        where: { id: 'sku-4' },
        data: { useType: 'trash_bag' },
      }],
    ]);

    expect(f.tx.product.update.mock.calls).toEqual(
      [0, 1].map((i) => [{
        where: { id: `product-${i}` },
        data: {
          scenarios: ['PICNIC', 'BEACH', 'DATE'],
        },
      }]),
    );

    expect(f.tx.ruleSet.create).toHaveBeenCalledTimes(1);

    expect(f.tx.ruleSet.create).toHaveBeenCalledWith({
      data: {
        version: 1,
        status: 'PUBLISHED',
        rules,
        createdById: adminId,
        publishedAt: expect.any(Date),
        logs: {
          create: {
            actorId: adminId,
            action: 'PUBLISH',
          },
        },
      },
    });

    expect(result).toMatchObject({
      version: 1,
      status: 'PUBLISHED',
      ruleCount: 21,
      updatedSkuCount: 3,
      updatedProductCount: 2,
    });
  });

  it('propagates RuleSet creation failure to the transaction', async () => {
    const f = fixture();

    f.tx.ruleSet.create.mockRejectedValue(
      new Error('Simulated database failure'),
    );

    await expect(f.run()).rejects.toThrow(
      'Simulated database failure',
    );
  });
});
