/** Kiểm tra phạm vi cập nhật mô tả, hướng dẫn sử dụng sản phẩm và khả năng hoàn tác khi ghi lỗi. */

import assert from 'node:assert/strict';

import { PrismaPg } from '@prisma/adapter-pg';

import {
  PrismaClient,
  Prisma,
} from '../src/generated/prisma/client.js';

import {
  getProductContents,
} from './product-content.js';

import {
  createContentPreview,
  applyContentPreview,
  type ProductContentDatabase,
} from './update-product-content-core.js';

const LOCAL_URL =
  'postgresql://dayora:dayora_local_test@127.0.0.1:5546/dayora_p6_content_test';

const TARGET =
  'local:127.0.0.1:5546/dayora_p6_content_test';

const contents = getProductContents();

const slugs = contents.map(
  (item) => item.slug,
);

/** Kết nối tới PostgreSQL dành riêng cho việc kiểm thử nội dung sản phẩm. */
function client() {
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: LOCAL_URL,
    }),
  });
}

type Row = Record<string, unknown>;

type Snapshot = Record<string, Row[]>;

type Reader = Pick<
  PrismaClient,
  '$queryRaw'
>;

/** Đọc các bảng trong lược đồ public và sắp xếp từng tập bản ghi để so sánh ổn định. */
async function snapshot(
  database: Reader,
): Promise<Snapshot> {
  const tables = await database.$queryRaw<
    { tablename: string }[]
  >`
    SELECT tablename::text AS tablename
    FROM pg_tables
    WHERE schemaname = 'public'
    ORDER BY tablename
  `;

  const result: Snapshot = {};

  for (const { tablename } of tables) {
    const identifier = Prisma.raw(
      `"public"."${tablename.replace(/"/g, '""')}"`,
    );

    const rows = await database.$queryRaw<
      { rows: Row[] }[]
    >`
      SELECT COALESCE(
        jsonb_agg(
          to_jsonb(t)
          ORDER BY to_jsonb(t)::text
        ),
        '[]'::jsonb
      ) AS rows
      FROM ${identifier} AS t
    `;

    result[tablename] = rows[0].rows;
  }

  return result;
}

/** Đọc lại dữ liệu qua kết nối mới sau khi giao dịch kết thúc. */
async function freshSnapshot() {
  const db = client();

  try {
    return await snapshot(db);
  } finally {
    await db.$disconnect();
  }
}

/** Loại khỏi phép so sánh đúng hai trường cho phép sửa trên các sản phẩm đích. Dữ liệu khác phải giữ nguyên. */
function protectedSnapshot(
  state: Snapshot,
): Snapshot {
  const result = structuredClone(state);

  const targetSlugs = new Set(slugs);

  result.Product = result.Product.map(
    (product) => {
      if (
        !targetSlugs.has(
          String(product.slug),
        )
      ) {
        return product;
      }

      const copy = { ...product };

      delete copy.description;
      delete copy.guide;

      return copy;
    },
  ).sort((a, b) =>
    String(a.id).localeCompare(String(b.id)),
  );

  return result;
}

/** Đặt lại nội dung của 26 sản phẩm thử và chuẩn bị thêm sản phẩm ngoài phạm vi để đối chứng. */
async function prepareFixture(
  db: PrismaClient,
) {
  const initial = await createContentPreview(
    db,
    TARGET,
  );

  assert.equal(
    initial.products.length,
    26,
  );

  // Dữ liệu chỉ dành cho database thử riêng. Giữ nguyên Supabase dùng chung.
  const reset = await db.product.updateMany({
    where: {
      slug: { in: slugs },
    },
    data: {
      description: null,
      guide: null,
    },
  });

  assert.equal(reset.count, 26);

  // Sản phẩm ngoài phạm vi kiểm thử phải được giữ nguyên.
  const extraSlug =
    'p6-content-test-unrelated-product';

  const existing = await db.product.findUnique({
    where: { slug: extraSlug },
  });

  if (!existing) {
    const source =
      await db.product.findUniqueOrThrow({
        where: { slug: slugs[0] },
      });

    await db.product.create({
      data: {
        slug: extraSlug,
        name: 'Unrelated local test product',
        description: 'DO NOT CHANGE',
        guide: 'DO NOT CHANGE',
        categoryId: source.categoryId,
        scenarios: source.scenarios,
        status: 'ACTIVE',
      },
    });
  }
}

/** Giả lập lỗi sau hai lần ghi thành công để xác nhận giao dịch không để lại dữ liệu dở dang. */
function injectFailure(
  db: PrismaClient,
  onFailure: (
    tx: Prisma.TransactionClient,
  ) => Promise<void>,
) {
  let successfulWrites = 0;

  const database = {
    product: db.product,

    // Dùng giao dịch thật để kiểm tra cơ chế hoàn tác của PostgreSQL.
    $transaction: async (
      callback: (
        tx: Prisma.TransactionClient,
      ) => Promise<unknown>,
      options: {
        isolationLevel: 'Serializable';
        maxWait: number;
        timeout: number;
      },
    ) =>
      db.$transaction(async (tx) => {
        const wrapped = new Proxy(tx, {
          /** Chỉ theo dõi thao tác ghi lên sản phẩm, chuyển tiếp các truy vấn khác đến phiên giao dịch. */
          get(target, key) {
            if (key === 'product') {
              return new Proxy(target.product, {
                /** Đếm các lần cập nhật đúng một sản phẩm và kích hoạt lỗi ở lần thứ hai. */
                get(delegate, method) {
                  if (method === 'updateMany') {
                    return async (
                      args: Prisma.ProductUpdateManyArgs,
                    ) => {
                      const result =
                        await delegate.updateMany(args);

                      assert.equal(
                        result.count,
                        1,
                      );

                      successfulWrites += 1;

                      if (
                        successfulWrites === 2
                      ) {
                        await onFailure(tx);

                        throw new Error(
                          'INJECTED_AFTER_TWO_WRITES',
                        );
                      }

                      return result;
                    };
                  }

                  const value = Reflect.get(
                    delegate,
                    method,
                  );

                  return typeof value === 'function'
                    ? value.bind(delegate)
                    : value;
                },
              });
            }

            const value = Reflect.get(
              target,
              key,
            );

            return typeof value === 'function'
              ? value.bind(target)
              : value;
          },
        });

        return callback(wrapped);
      }, options),
  } as unknown as ProductContentDatabase;

  return {
    database,
    // Cho phép ca thử kiểm tra lỗi có xảy ra đúng sau hai lần ghi hay không.
    getSuccessfulWrites:
      () => successfulWrites,
  };
}

/** Xác thực môi trường thử rồi đối chiếu dữ liệu sau lần ghi thất bại và lần cập nhật thành công. */
async function main() {
  assert.equal(
    process.env.DATABASE_URL,
    LOCAL_URL,
    'DATABASE_URL must be the isolated content-test DB',
  );

  assert.equal(
    process.env.DIRECT_URL,
    LOCAL_URL,
    'DIRECT_URL must be the isolated content-test DB',
  );

  const db = client();

  try {
    const identity = await db.$queryRaw<
      {
        database: string;
        username: string;
      }[]
    >`
      SELECT
        current_database()::text AS database,
        current_user::text AS username
    `;

    assert.equal(
      identity[0].database,
      'dayora_p6_content_test',
    );

    assert.equal(
      identity[0].username,
      'dayora',
    );

    console.log(
      'ISOLATED LOCAL POSTGRES VERIFIED',
    );

    await prepareFixture(db);

    // PG01: lập bản xem trước không được thay đổi bảng dữ liệu nào.
    const before = await freshSnapshot();

    const preview = await createContentPreview(
      db,
      TARGET,
    );

    assert.equal(
      preview.products.length,
      26,
    );

    assert.deepEqual(
      await freshSnapshot(),
      before,
    );

    console.log(
      'PG01 PASS: preview is read-only',
    );

    // PG02: hoàn tác giao dịch sau khi hai lần ghi thực tế đã thành công.
    let insideTransaction = false;

    const injected = injectFailure(
      db,
      async (tx) => {
        const written =
          await tx.product.count({
            where: {
              slug: { in: slugs },
              description: { not: null },
            },
          });

        assert.equal(written, 2);

        insideTransaction = true;
      },
    );

    await assert.rejects(
      applyContentPreview(
        injected.database,
        preview,
        TARGET,
      ),
      /INJECTED_AFTER_TWO_WRITES/,
    );

    assert.equal(
      injected.getSuccessfulWrites(),
      2,
    );

    assert.equal(
      insideTransaction,
      true,
    );

    assert.deepEqual(
      await freshSnapshot(),
      before,
      'Rollback did not restore the original state',
    );

    console.log(
      'PG02 PASS: rollback after two actual writes',
    );

    // PG03: từ chối bản xem trước đã cũ sau khi có cập nhật khác.
    const first = preview.products[0];

    const writer = client();

    try {
      await writer.product.update({
        where: { id: first.id },
        data: {
          description: 'CONCURRENT LOCAL EDIT',
        },
      });
    } finally {
      await writer.$disconnect();
    }

    const edited = await freshSnapshot();

    await assert.rejects(
      applyContentPreview(
        db,
        preview,
        TARGET,
      ),
      /Product changed after preview/,
    );

    assert.deepEqual(
      await freshSnapshot(),
      edited,
      'Stale apply changed database content',
    );

    console.log(
      'PG03 PASS: stale preview rejected; newer edit preserved',
    );

    await db.product.update({
      where: { id: first.id },
      data: {
        description: first.before.description,
        guide: first.before.guide,
      },
    });

    assert.deepEqual(
      await freshSnapshot(),
      before,
    );

    // PG04: chỉ ghi nhận thay đổi cho 26 sản phẩm đã được duyệt.
    const applyPreview =
      await createContentPreview(db, TARGET);

    const applied =
      await applyContentPreview(
        db,
        applyPreview,
        TARGET,
      );

    assert.deepEqual(applied, {
      updated: 26,
      unchanged: 0,
    });

    const after = await freshSnapshot();

    const expected = new Map(
      contents.map(
        (item) => [item.slug, item],
      ),
    );

    const products =
      await db.product.findMany({
        where: {
          slug: { in: slugs },
        },
      });

    assert.equal(products.length, 26);

    for (const product of products) {
      const content = expected.get(
        product.slug,
      );

      assert.ok(content);

      assert.equal(
        product.description,
        content.description,
      );

      assert.equal(
        product.guide,
        content.guide,
      );
    }

    assert.deepEqual(
      protectedSnapshot(after),
      protectedSnapshot(before),
      'Protected database content changed',
    );

    console.log(
      'PG04 PASS: exact content scope; protected data unchanged',
    );

    // PG05: chạy lại với bản xem trước mới không tạo thay đổi thừa.
    const repeatPreview =
      await createContentPreview(db, TARGET);

    const repeated =
      await applyContentPreview(
        db,
        repeatPreview,
        TARGET,
      );

    assert.deepEqual(repeated, {
      updated: 0,
      unchanged: 26,
    });

    assert.deepEqual(
      await freshSnapshot(),
      after,
    );

    console.log(
      'PG05 PASS: idempotent; zero additional writes',
    );

    // PG06: bản xem trước cũ không được áp dụng lại.
    await assert.rejects(
      applyContentPreview(
        db,
        applyPreview,
        TARGET,
      ),
      /Product changed after preview/,
    );

    assert.deepEqual(
      await freshSnapshot(),
      after,
    );

    console.log(
      'PG06 PASS: old preview replay rejected',
    );

    console.log(JSON.stringify({
      summary: '6/6 PASS',
      environment: 'ISOLATED_LOCAL_POSTGRES',
      productsUpdated: applied.updated,
      repeatedWrites: repeated.updated,
      rollbackVerified: true,
      protectedDataUnchanged: true,
      sharedSupabaseUsed: false,
      fullSeedUsed: false,
      completedAt: new Date().toISOString(),
    }, null, 2));
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
