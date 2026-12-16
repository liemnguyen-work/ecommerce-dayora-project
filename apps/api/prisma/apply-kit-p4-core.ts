/**
 * Kiểm tra bản xem trước đã duyệt và áp dụng đúng phạm vi dữ liệu Kit Builder bằng giao dịch.
 */

import { isDeepStrictEqual } from 'node:util';
import type { Prisma } from '../src/generated/prisma/client.js';
import { rules, validateRules } from './kit-rules-v1.js';

export type ApprovedPreview = {
  mode: string;
  databaseWritten: boolean;
  skuChanges: {
    id: string;
    code: string;
    beforeUseType: string;
    afterUseType: string;
    unchanged: {
      unit: string;
      unitQty: number;
      price: number;
      salePrice: number | null;
      stock: number;
      reserved: number;
    };
  }[];
  productChanges: {
    skuCode: string;
    productId: string;
    productName: string;
    beforeScenarios: string[];
    afterScenarios: string[];
  }[];
  affectedProductSkus: {
    code: string;
    productId: string;
  }[];
  proposedRuleSet: {
    version: number;
    status: string;
    ruleCount: number;
    rules: unknown;
    changeLogAction: string;
  };
};

export const APPROVED_ADMIN_ID =
  'cfda7380-b266-4122-8550-ed5d1b24acae';

/**
 * Chỉ chấp nhận đúng mã quản trị viên đã được phê duyệt cho đợt áp dụng dữ liệu.
 */
export function assertApprovedAdminId(adminId: string) {
  if (adminId !== APPROVED_ADMIN_ID) {
    throw new Error('Admin ID is not the approved actor');
  }
}

const expectedSkuChanges = {
  'DAY-VS-001': 'trash_bag',
  'DAY-VS-002': 'tissue',
  'DAY-VS-004': 'trash_bag',
};

const expectedCodes = [
  'DAY-BL-001',
  'DAY-VS-001',
  'DAY-VS-002',
  'DAY-VS-003',
  'DAY-VS-004',
];

/**
 * Dừng thao tác ngay khi một điều kiện an toàn không được đáp ứng.
 */
function ensure(
  condition: unknown,
  message: string,
): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

/**
 * Đối chiếu sâu dữ liệu thực tế với giá trị được phê duyệt.
 */
function equal(
  actual: unknown,
  expected: unknown,
  message: string,
) {
  ensure(
    isDeepStrictEqual(actual, expected),
    message,
  );
}

/**
 * Kiểm tra phạm vi SKU, sản phẩm và quy tắc trong bản xem trước trước khi cho ghi.
 */
export function validatePreview(
  preview: ApprovedPreview,
) {
  ensure(
    preview.mode === 'PREVIEW_ONLY' &&
      preview.databaseWritten === false,
    'Invalid preview metadata',
  );

  equal(
    preview.skuChanges.map((item) => item.code).sort(),
    expectedCodes,
    'Unexpected SKU scope',
  );

  const changes = preview.skuChanges
    .filter(
      (item) =>
        item.beforeUseType !== item.afterUseType,
    )
    .map((item) => [
      item.code,
      item.afterUseType,
    ]);

  equal(
    Object.fromEntries(changes),
    expectedSkuChanges,
    'Unexpected useType changes',
  );

  equal(
    preview.productChanges
      .map((item) => item.skuCode)
      .sort(),
    ['DAY-BL-001', 'DAY-VS-001'],
    'Unexpected Product scope',
  );

  ensure(
    new Set(
      preview.productChanges.map(
        (item) => item.productId,
      ),
    ).size === 2,
    'Expected two distinct Products',
  );

  for (const item of preview.productChanges) {
    equal(
      item.afterScenarios,
      [...new Set([...item.beforeScenarios, 'DATE'])],
      'Unexpected scenario change',
    );
  }

  validateRules(rules);

  ensure(
    preview.proposedRuleSet.version === 1 &&
      preview.proposedRuleSet.status === 'PUBLISHED' &&
      preview.proposedRuleSet.ruleCount === 21 &&
      preview.proposedRuleSet.changeLogAction === 'PUBLISH',
    'Unexpected RuleSet metadata',
  );

  equal(
    preview.proposedRuleSet.rules,
    rules,
    'Approved rules differ from current seed',
  );

  for (const rule of rules) {
    ensure(
      rule.mode === 'shared' ||
        rule.mode === 'per_person',
      'Invalid persisted RuleSet mode',
    );
  }

  for (const scenario of ['PICNIC', 'DATE', 'BEACH']) {
    ensure(
      rules.some(
        (rule) =>
          rule.scenario === scenario &&
          rule.essential === true,
      ),
      `Missing essential rule: ${scenario}`,
    );
  }
}

/**
 * Khóa và đối chiếu trạng thái dữ liệu rồi áp dụng các thay đổi đã duyệt trong cùng giao dịch.
 */
export async function applyKitP4(
  tx: Prisma.TransactionClient,
  preview: ApprovedPreview,
  adminId: string,
) {
  validatePreview(preview);

  ensure(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      adminId,
    ),
    'A real approved Admin UUID is required',
  );

  assertApprovedAdminId(adminId);

  // Dùng cùng nhóm khóa với AdminRuleSetsService để tránh cập nhật quy tắc đồng thời.
  await tx.$queryRaw`
    SELECT 1::int AS locked
    FROM pg_advisory_xact_lock(704002)
  `;

  await tx.$executeRaw`
    LOCK TABLE "RuleSet", "Product", "Sku"
    IN SHARE ROW EXCLUSIVE MODE
  `;

  const existing = await tx.ruleSet.findFirst({
    where: {
      OR: [
        { version: 1 },
        { status: 'PUBLISHED' },
      ],
    },
    select: {
      id: true,
      version: true,
      status: true,
    },
  });

  ensure(
    !existing,
    'Stop: RuleSet v1 or a PUBLISHED RuleSet already exists',
  );

  await tx.$queryRaw`
    SELECT id FROM "User"
    WHERE id = ${adminId}
    FOR UPDATE
  `;

  const admin = await tx.user.findUnique({
    where: { id: adminId },
    select: {
      id: true,
      role: true,
      isActive: true,
    },
  });

  ensure(
    admin &&
      admin.role === 'ADMIN' &&
      admin.isActive === true,
    'Approved Admin is missing or inactive',
  );

  // Khóa và đối chiếu từng sản phẩm, SKU đã được duyệt trước khi ghi dữ liệu.
  for (const item of preview.productChanges) {
    await tx.$queryRaw`
      SELECT id FROM "Product"
      WHERE id = ${item.productId}
      FOR UPDATE
    `;
  }

  for (const item of preview.skuChanges) {
    await tx.$queryRaw`
      SELECT id FROM "Sku"
      WHERE id = ${item.id}
      FOR UPDATE
    `;
  }

  const currentSkus = await tx.sku.findMany({
    where: {
      code: { in: expectedCodes },
    },
    select: {
      id: true,
      code: true,
      productId: true,
      useType: true,
      unit: true,
      unitQty: true,
      price: true,
      salePrice: true,
      stock: true,
      reserved: true,
      status: true,
      product: {
        select: {
          id: true,
          name: true,
          scenarios: true,
          status: true,
        },
      },
    },
  });

  ensure(
    currentSkus.length === 5,
    'Expected exactly five reviewed SKUs',
  );

  for (const expected of preview.skuChanges) {
    const sku = currentSkus.find(
      (item) => item.code === expected.code,
    );

    ensure(
      sku &&
        sku.id === expected.id &&
        sku.status === 'ACTIVE' &&
        sku.product.status === 'ACTIVE',
      `SKU identity or status changed: ${expected.code}`,
    );

    equal(
      sku.useType,
      expected.beforeUseType,
      `useType changed: ${sku.code}`,
    );

    equal(
      {
        unit: sku.unit,
        unitQty: sku.unitQty,
        price: sku.price,
        salePrice: sku.salePrice,
        stock: sku.stock,
        reserved: sku.reserved,
      },
      expected.unchanged,
      `Protected SKU fields changed: ${sku.code}`,
    );
  }

  for (const expected of preview.productChanges) {
    const sku = currentSkus.find(
      (item) => item.code === expected.skuCode,
    );

    ensure(
      sku &&
        sku.productId === expected.productId &&
        sku.product.name === expected.productName,
      `Product identity changed: ${expected.skuCode}`,
    );

    equal(
      sku.product.scenarios,
      expected.beforeScenarios,
      `Product scenarios changed: ${expected.skuCode}`,
    );
  }

  const siblings = await tx.sku.findMany({
    where: {
      productId: {
        in: preview.productChanges.map(
          (item) => item.productId,
        ),
      },
    },
    select: {
      code: true,
      productId: true,
    },
    orderBy: { code: 'asc' },
  });

  equal(
    siblings,
    preview.affectedProductSkus,
    'Affected Product SKU scope changed',
  );

  // Chỉ bắt đầu thay đổi dữ liệu sau khi hoàn tất toàn bộ kiểm tra ở trên.

  for (const item of preview.skuChanges) {
    if (item.beforeUseType === item.afterUseType) {
      continue;
    }

    await tx.sku.update({
      where: { id: item.id },
      data: {
        useType: item.afterUseType,
      },
    });
  }

  for (const item of preview.productChanges) {
    const sku = currentSkus.find(
      (row) => row.code === item.skuCode,
    )!;

    await tx.product.update({
      where: { id: item.productId },
      data: {
        scenarios: [
          ...new Set([
            ...sku.product.scenarios,
            'DATE' as const,
          ]),
        ],
      },
    });
  }

  const ruleSet = await tx.ruleSet.create({
    data: {
      version: 1,
      status: 'PUBLISHED',
      rules: rules as Prisma.InputJsonValue,
      createdById: admin.id,
      publishedAt: new Date(),
      logs: {
        create: {
          actorId: admin.id,
          action: 'PUBLISH',
        },
      },
    },
  });

  return {
    ruleSetId: ruleSet.id,
    version: ruleSet.version,
    status: ruleSet.status,
    ruleCount: rules.length,
    updatedSkuCount: 3,
    updatedProductCount: 2,
  };
}
