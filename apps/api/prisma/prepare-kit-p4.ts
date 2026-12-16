/**
 * Tạo bản xem trước thay đổi dữ liệu Kit Builder để kiểm tra trước khi ghi.
 */


import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';
import { rules, validateRules } from './kit-rules-v1.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is required');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const targetCodes = [
  'DAY-VS-001',
  'DAY-VS-002',
  'DAY-VS-003',
  'DAY-VS-004',
  'DAY-BL-001',
];

const expectedUseTypes: Record<string, string> = {
  'DAY-VS-001': 'trash_bag',
  'DAY-VS-002': 'tissue',
  'DAY-VS-003': 'cleaning',
  'DAY-VS-004': 'trash_bag',
  'DAY-BL-001': 'drink_personal',
};

const allowedCurrentUseTypes: Record<string, string[]> = {
  'DAY-VS-001': ['waste_bag', 'trash_bag'],
  'DAY-VS-002': ['cleaning', 'tissue'],
  'DAY-VS-003': ['cleaning'],
  'DAY-VS-004': ['waste_bag', 'trash_bag'],
  'DAY-BL-001': ['drink_personal'],
};

const expectedUnitQty: Record<string, number> = {
  'DAY-VS-001': 20,
  'DAY-VS-002': 100,
  'DAY-VS-003': 1,
  'DAY-VS-004': 15,
  'DAY-BL-001': 1,
};

const dateProductCodes = [
  'DAY-BL-001',
  'DAY-VS-001',
];

/**
 * Đọc hiện trạng dữ liệu và xuất phạm vi thay đổi đề xuất mà chưa áp dụng vào cơ sở dữ liệu.
 */
async function main() {
  validateRules(rules);

  // Chỉ lập bản xem trước, giữ nguyên toàn bộ dữ liệu trong database.
  const snapshot = await prisma.$transaction(
    async (tx) => {
      const existing = await tx.ruleSet.findUnique({
        where: { version: 1 },
        select: {
          id: true,
          version: true,
          status: true,
          rules: true,
          publishedAt: true,
        },
      });

      if (existing) {
        console.log(
          JSON.stringify(
            {
              blocked: true,
              reason: 'RuleSet v1 already exists',
              existing,
            },
            null,
            2,
          ),
        );

        throw new Error(
          'Stop and review existing RuleSet v1',
        );
      }

      const admins = await tx.user.findMany({
        where: {
          role: 'ADMIN',
          isActive: true,
        },
        select: {
          id: true,
        },
        orderBy: {
          id: 'asc',
        },
      });

      if (admins.length === 0) {
        throw new Error(
          'No active Admin available',
        );
      }

      const skus = await tx.sku.findMany({
        where: {
          code: {
            in: targetCodes,
          },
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
        orderBy: {
          code: 'asc',
        },
      });

      if (skus.length !== targetCodes.length) {
        throw new Error(
          'One or more target SKUs are missing',
        );
      }

      for (const sku of skus) {
        if (
          !allowedCurrentUseTypes[sku.code].includes(
            sku.useType,
          )
        ) {
          throw new Error(
            `Unexpected useType: ${sku.code}`,
          );
        }

        if (
          sku.unitQty !== expectedUnitQty[sku.code]
        ) {
          throw new Error(
            `Unexpected unitQty: ${sku.code}`,
          );
        }

        if (
          sku.status !== 'ACTIVE' ||
          sku.product.status !== 'ACTIVE'
        ) {
          throw new Error(
            `Inactive SKU or Product: ${sku.code}`,
          );
        }
      }

      const skuChanges = skus.map((sku) => ({
        id: sku.id,
        code: sku.code,
        beforeUseType: sku.useType,
        afterUseType: expectedUseTypes[sku.code],
        unchanged: {
          unit: sku.unit,
          unitQty: sku.unitQty,
          price: sku.price,
          salePrice: sku.salePrice,
          stock: sku.stock,
          reserved: sku.reserved,
        },
      }));

      const productChanges = skus
        .filter((sku) =>
          dateProductCodes.includes(sku.code),
        )
        .map((sku) => ({
          skuCode: sku.code,
          productId: sku.productId,
          productName: sku.product.name,
          beforeScenarios: sku.product.scenarios,
          afterScenarios: [
            ...new Set([
              ...sku.product.scenarios,
              'DATE',
            ]),
          ],
        }));

      const affectedProductIds =
        productChanges.map(
          (product) => product.productId,
        );

      const affectedProductSkus =
        await tx.sku.findMany({
          where: {
            productId: {
              in: affectedProductIds,
            },
          },
          select: {
            code: true,
            productId: true,
          },
          orderBy: {
            code: 'asc',
          },
        });

      return {
        mode: 'PREVIEW_ONLY',
        capturedAt: new Date().toISOString(),
        adminCandidates: admins,
        skuChanges,
        productChanges,
        affectedProductSkus,
        proposedRuleSet: {
          version: 1,
          status: 'PUBLISHED',
          ruleCount: rules.length,
          rules,
          createdById:
            'Admin to be approved by Liêm',
          changeLogAction: 'PUBLISH',
        },
        databaseWritten: false,
      };
    },
    {
      isolationLevel: 'RepeatableRead',
    },
  );

  console.log(
    JSON.stringify(snapshot, null, 2),
  );
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
