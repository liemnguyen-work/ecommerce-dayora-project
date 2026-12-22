/** Kiểm tra thứ tự sản phẩm bán chạy và cách hiển thị khi chưa có doanh số hợp lệ trên PostgreSQL cục bộ. */

import 'reflect-metadata';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  type Prisma,
} from '../src/generated/prisma/client.js';

import { CatalogService } from '../src/catalog/catalog.service.js';
import { AdminCatalogService } from '../src/admin-catalog/admin-catalog.service.js';
import type { PrismaService } from '../src/prisma/prisma.service.js';

const LOCAL_URL =
  'postgresql://dayora:dayora_local_test@127.0.0.1:5546/dayora_p6_bestseller_integrated_test';

const PREFIX = `p714-${randomUUID()}`;

const passed: string[] = [];

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Ghi mã ca đã đạt để đối chiếu với danh sách kết quả khi kết thúc. */
function pass(id: string, message: string) {
  passed.push(id);
  console.log(`${id} PASS: ${message}`);
}

/** Xác nhận kết nối cục bộ rồi dựng các tình huống bán hàng trong một nhóm sản phẩm thử riêng. */
async function main() {
  assert.equal(
    process.env.DATABASE_URL,
    LOCAL_URL,
    'STOP: DATABASE_URL must be isolated local database',
  );

  assert.equal(
    process.env.DIRECT_URL,
    LOCAL_URL,
    'STOP: DIRECT_URL must be isolated local database',
  );

  const db = new PrismaClient({
    adapter: new PrismaPg({
      connectionString: LOCAL_URL,
    }),
  });

  const productIds: string[] = [];
  const skuIds: string[] = [];
  const orderIds: string[] = [];

  let categoryId: string | undefined;
  let userId: string | undefined;

  try {
    const identity = await db.$queryRaw<
      { database: string; username: string }[]
    >`
      SELECT
        current_database()::text AS database,
        current_user::text AS username
    `;
assert.equal(
  identity[0].database,
  'dayora_p6_bestseller_integrated_test',
);
    assert.equal(
      identity[0].username,
      'dayora',
    );

    console.log('ISOLATED LOCAL POSTGRES VERIFIED');

    const originalProducts =
      await db.product.findMany({
        orderBy: { id: 'asc' },
      });

    assert.equal(originalProducts.length, 26);

    const category = await db.category.create({
      data: {
        code: PREFIX,
        name: 'P714 Bestseller Test',
      },
    });

    categoryId = category.id;

    const user = await db.user.create({
      data: {
        email: `${PREFIX}@example.invalid`,
        passwordHash: 'local-test-not-for-login',
        fullName: 'P714 Local Test',
        role: 'CUSTOMER',
      },
    });

    userId = user.id;

    const catalog = new CatalogService(
      db as unknown as PrismaService,
    );

    const admin = new AdminCatalogService(
      db as unknown as PrismaService,
    );

    /** Tạo sản phẩm có thời điểm đăng và cờ nổi bật xác định để kiểm tra thứ tự khi doanh số bằng nhau. */
    async function createProduct(
      key: string,
      isFeatured: boolean,
      createdAt: Date,
      id?: string,
    ) {
      const product = await db.product.create({
        data: {
          ...(id ? { id } : {}),
          slug: `${PREFIX}-${key}`,
          name: `${PREFIX}-${key}`,
          categoryId: category.id,
          scenarios: ['PICNIC'],
          isFeatured,
          status: 'ACTIVE',
          createdAt,
        },
      });

      productIds.push(product.id);

      return product;
    }

    /** Tạo biến thể với trạng thái bán được chỉ định và lưu lại mã để dọn dữ liệu sau khi thử. */
    async function createSku(
      productId: string,
      key: string,
      status: 'ACTIVE' | 'INACTIVE' = 'ACTIVE',
    ) {
      const sku = await db.sku.create({
        data: {
          code: `${PREFIX}-${key}`,
          productId,
          color: 'Test',
          price: 1000,
          stock: 100,
          reserved: 0,
          unit: 'Test',
          unitQty: 1,
          useType: 'test',
          status,
        },
      });

      skuIds.push(sku.id);

      return sku;
    }

    const now = new Date();

    const oldDate =
      new Date(now.getTime() - 10 * DAY);

    const newDate =
      new Date(now.getTime() - DAY);

    const normal = await createProduct(
      'normal',
      false,
      newDate,
    );

    const featuredOld = await createProduct(
      'featured-old',
      true,
      oldDate,
    );

    const featuredA = await createProduct(
      'featured-z-name',
      true,
      newDate,
      `${PREFIX}-a`,
    );

    const featuredB = await createProduct(
      'featured-a-name',
      true,
      newDate,
      `${PREFIX}-b`,
    );

    const normalSku = await createSku(
      normal.id,
      'normal-sku',
    );

    const normalSku2 = await createSku(
      normal.id,
      'normal-sku-2',
    );

    const normalInactiveSku = await createSku(
      normal.id,
      'normal-inactive-sku',
      'INACTIVE',
    );

    const oldSku = await createSku(
      featuredOld.id,
      'old-sku',
    );

    const aSku = await createSku(
      featuredA.id,
      'a-sku',
    );

    const bSku = await createSku(
      featuredB.id,
      'b-sku',
    );

    const fallbackIds = [
      featuredA.id,
      featuredB.id,
      featuredOld.id,
      normal.id,
    ];

    /** Lấy danh sách bán chạy theo giới hạn cần kiểm tra, chỉ xét nhóm hàng của lần chạy này. */
    async function getRanking(limit = 8) {
      return catalog.list({
        category: PREFIX,
        sort: 'bestseller',
        limit,
      });
    }

    /** Tách mã sản phẩm theo đúng thứ tự trả về để so sánh với bảng xếp hạng dự kiến. */
    async function rankingIds(limit = 8) {
      const response = await getRanking(limit);

      return response.items.map((item) => item.id);
    }

    /** Tạo đơn và các dòng hàng trong cùng giao dịch với thời gian, số lượng và trạng thái do ca thử quy định. */
    async function createOrder(
      key: string,
      paymentStatus: Prisma.OrderCreateInput['paymentStatus'],
      status: Prisma.OrderCreateInput['status'],
      createdAt: Date,
      lines: { skuId: string; quantity: number }[],
    ) {
      const subtotal = lines.reduce(
        (sum, line) => sum + line.quantity * 1000,
        0,
      );

      const order = await db.$transaction(async (tx) => {
        const created = await tx.order.create({
          data: {
            code: `${PREFIX}-${key}`,
            userId: user.id,
            paymentStatus,
            status,
            recipientName: 'Local Test',
            recipientPhone: '0900000000',
            address: 'Local test only',
            shippingZone: 'LOCAL_TEST',
            subtotal,
            discount: 0,
            shippingFee: 0,
            total: subtotal,
            createdAt,
          },
        });

        for (const line of lines) {
          const sku = await tx.sku.findUniqueOrThrow({
            where: { id: line.skuId },
            include: { product: true },
          });

          await tx.orderItem.create({
            data: {
              orderId: created.id,
              skuId: sku.id,
              productName: sku.product.name,
              skuCode: sku.code,
              color: sku.color,
              unitSnapshot: sku.unit,
              unitPrice: 1000,
              quantity: line.quantity,
              lineTotal: line.quantity * 1000,
            },
          });
        }

        return created;
      });

      orderIds.push(order.id);

      return order;
    }

    // PG01: các sản phẩm thử chưa có đơn hàng.
    assert.deepEqual(
      await rankingIds(),
      fallbackIds,
    );

    pass(
      'PG01',
      'no orders: featured, createdAt DESC, id ASC',
    );

    // PG02: đơn chưa thanh toán không được tính vào số lượng bán.
    await createOrder(
      'unpaid',
      'UNPAID',
      'PENDING_PAYMENT',
      newDate,
      [{ skuId: normalSku.id, quantity: 500 }],
    );

    assert.deepEqual(
      await rankingIds(),
      fallbackIds,
    );

    pass(
      'PG02',
      'unpaid orders do not contribute',
    );

    // PG03: loại đơn đã hủy dù đã có thanh toán.
    await createOrder(
      'cancelled',
      'PAID',
      'CANCELLED',
      newDate,
      [{ skuId: normalSku.id, quantity: 500 }],
    );

    assert.deepEqual(
      await rankingIds(),
      fallbackIds,
    );

    pass(
      'PG03',
      'cancelled paid orders do not contribute',
    );

    // PG04: kiểm tra đơn ngoài khoảng thời gian, thanh toán lỗi và hết hạn.
    await createOrder(
      'outside-window',
      'PAID',
      'COMPLETED',
      new Date(now.getTime() - 31 * DAY),
      [{ skuId: normalSku.id, quantity: 500 }],
    );

    await createOrder(
      'future-order',
      'PAID',
      'CONFIRMED',
      new Date(now.getTime() + DAY),
      [{ skuId: normalSku.id, quantity: 500 }],
    );

    await createOrder(
      'failed',
      'FAILED',
      'PENDING_PAYMENT',
      newDate,
      [{ skuId: normalSku.id, quantity: 500 }],
    );

    await createOrder(
      'expired',
      'EXPIRED',
      'PENDING_PAYMENT',
      newDate,
      [{ skuId: normalSku.id, quantity: 500 }],
    );

    assert.deepEqual(
      await rankingIds(),
      fallbackIds,
    );

    pass(
      'PG04',
      'outside-window, future, failed and expired excluded',
    );

    // PG05: cộng số lượng bán hợp lệ của nhiều SKU,
    // bao gồm lịch sử bán của SKU hiện đã ngừng hoạt động.
    await createOrder(
      'valid-normal',
      'PAID',
      'COMPLETED',
      newDate,
      [
        { skuId: normalSku.id, quantity: 5 },
        { skuId: normalSku2.id, quantity: 6 },
        { skuId: normalInactiveSku.id, quantity: 4 },
      ],
    );

    await createOrder(
      'valid-featured-old',
      'PAID',
      'CONFIRMED',
      newDate,
      [{ skuId: oldSku.id, quantity: 12 }],
    );

    assert.deepEqual(
      await rankingIds(),
      [
        normal.id,
        featuredOld.id,
        featuredA.id,
        featuredB.id,
      ],
    );

    pass(
      'PG05',
      'quantity aggregation: 15 > 12 > 0; inactive historical SKU included',
    );

    // PG06: kiểm tra thứ tự khi số lượng bán dương bằng nhau.
    await createOrder(
      'equal-sales',
      'PAID',
      'COMPLETED',
      newDate,
      [
        { skuId: oldSku.id, quantity: 3 },
        { skuId: aSku.id, quantity: 15 },
        { skuId: bSku.id, quantity: 15 },
      ],
    );

    assert.deepEqual(
      await rankingIds(),
      fallbackIds,
    );

    pass(
      'PG06',
      'equal positive sales use featured, createdAt and id',
    );

    // PG07: giới hạn số kết quả sau khi xếp hạng.
    const limited = await getRanking(2);

    assert.equal(limited.total, 4);

    assert.deepEqual(
      limited.items.map((item) => item.id),
      fallbackIds.slice(0, 2),
    );

    assert.ok(
      limited.items.every(
        (item) => item.createdAt instanceof Date,
      ),
    );

    pass(
      'PG07',
      'limit after ranking, total preserved, createdAt returned',
    );

    // PG08: quản trị tạo sản phẩm mà không truyền createdAt.
    const lowerBound = Date.now() - 2000;

    const created = await admin.createProduct({
      slug: `${PREFIX}-admin-created`,
      name: 'Local Admin Product',
      categoryId: category.id,
      description: 'Local test description',
      guide: 'Local test guide',
      material: 'Test material',
      status: 'ACTIVE',
      isFeatured: false,
      scenarios: ['PICNIC'],
    });

    productIds.push(created.id);

    assert.ok(
      created.createdAt.getTime() >= lowerBound,
    );

    assert.ok(
      created.createdAt.getTime() <= Date.now() + 2000,
    );

    pass(
      'PG08',
      'new product receives default createdAt',
    );

    // PG09: cập nhật sản phẩm phải giữ thời điểm tạo createdAt.
    await delay(1100);

    const edited = await admin.updateProduct(
      created.id,
      {
        name: 'Edited local product',
        description: 'Edited local description',
        isFeatured: true,
      },
    );

    assert.equal(
      edited.name,
      'Edited local product',
    );

    assert.equal(
      edited.createdAt.getTime(),
      created.createdAt.getTime(),
    );

    pass(
      'PG09',
      'Admin edit preserves original createdAt',
    );

    // PG10: dữ liệu sản phẩm ban đầu được giữ nguyên.
    const currentOriginalProducts =
      await db.product.findMany({
        where: {
          id: {
            in: originalProducts.map((item) => item.id),
          },
        },
        orderBy: { id: 'asc' },
      });

    assert.deepEqual(
      currentOriginalProducts,
      originalProducts,
    );

    pass(
      'PG10',
      'all 26 original products preserved',
    );

  } finally {
    try {
      await db.$transaction(async (tx) => {
        if (orderIds.length > 0) {
          await tx.orderItem.deleteMany({
            where: {
              orderId: { in: orderIds },
            },
          });

          await tx.order.deleteMany({
            where: {
              id: { in: orderIds },
            },
          });
        }

        if (skuIds.length > 0) {
          await tx.sku.deleteMany({
            where: {
              id: { in: skuIds },
            },
          });
        }

        if (productIds.length > 0) {
          await tx.product.deleteMany({
            where: {
              id: { in: productIds },
            },
          });
        }

        if (userId) {
          await tx.user.delete({
            where: { id: userId },
          });
        }

        if (categoryId) {
          await tx.category.delete({
            where: { id: categoryId },
          });
        }
      });

      console.log(
        'Local test fixtures cleaned up',
      );

    } finally {
      await db.$disconnect();
    }
  }

  assert.equal(passed.length, 10);

  console.log(JSON.stringify({
    task: 'PRJ-P6-BD2-2.6',
    issue: 714,
    summary: '10/10 PASS',
    environment: 'ISOLATED_LOCAL_POSTGRES',
    salesWindow: 'Order.createdAt; rolling 30 days',
    sharedSupabaseUsed: false,
    completedAt: new Date().toISOString(),
  }, null, 2));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
