/** Kiểm tra phát hành quy tắc Kit Builder trên PostgreSQL cục bộ, gồm hoàn tác và tranh chấp khi hai phiên cùng ghi. */

import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  PrismaClient,
  type Prisma,
} from '../src/generated/prisma/client.js';
import {
  applyKitP4,
  APPROVED_ADMIN_ID,
  validatePreview,
  type ApprovedPreview,
} from './apply-kit-p4-core.js';

const LOCAL_URL =
  'postgresql://dayora_test:dayora_local_test_only@127.0.0.1:55432/dayora_p4_isolated';

const EXPECTED_SHA =
  'a2bddf31ab907e6eace8a2fbd950735d01bbb8f48eabfb858d81f898dd45e16c';

const evidencePath = join(
  homedir(),
  'Desktop/dayora-p4-postgres-evidence.json',
);

const evidence: Record<string, unknown>[] = [];

/** Lưu dần kết quả từng ca để giữ được bằng chứng nếu ca tiếp theo dừng giữa chừng. */
function record(data: Record<string, unknown>) {
  evidence.push(data);
  writeFileSync(
    evidencePath,
    JSON.stringify(evidence, null, 2),
  );
}

/** Mở một kết nối Prisma riêng tới cơ sở dữ liệu thử để các phiên có thể giữ khóa độc lập. */
function client() {
  return new PrismaClient({
    adapter: new PrismaPg({
      connectionString: LOCAL_URL,
    }),
  });
}

const options = {
  isolationLevel: 'ReadCommitted' as const,
  maxWait: 10000,
  timeout: 30000,
};

/** Đối chiếu mã băm và xác thực bản xem trước rồi mới dùng làm dữ liệu thử. */
function loadPreview(): ApprovedPreview {
  const raw = readFileSync(
    join(
      homedir(),
      'Desktop/dayora-p4-preview-review.json',
    ),
  );

  assert.equal(
    createHash('sha256').update(raw).digest('hex'),
    EXPECTED_SHA,
    'Preview hash mismatch',
  );

  const preview = JSON.parse(
    raw.toString('utf8'),
  ) as ApprovedPreview;

  validatePreview(preview);

  return preview;
}

/** Đọc SKU, sản phẩm, phiên bản quy tắc và nhật ký theo thứ tự cố định để so sánh trước và sau khi ghi. */
async function snapshot(tx: Prisma.TransactionClient) {
  return {
    skus: await tx.sku.findMany({
      orderBy: { code: 'asc' },
    }),
    products: await tx.product.findMany({
      orderBy: { id: 'asc' },
    }),
    rulesets: await tx.ruleSet.findMany({
      orderBy: { version: 'asc' },
    }),
    logs: await tx.ruleChangeLog.findMany({
      orderBy: { id: 'asc' },
    }),
  };
}

/** Đọc lại bằng phiên mới để chỉ thấy dữ liệu đã được xác nhận ở cơ sở dữ liệu. */
async function freshSnapshot() {
  const db = client();

  try {
    return await snapshot(db);
  } finally {
    await db.$disconnect();
  }
}

type Snapshot = Awaited<ReturnType<typeof snapshot>>;

/** Xác nhận chỉ thuộc tính công dụng của các SKU trong bản xem trước được phép thay đổi. */
function checkSkuChanges(
  before: Snapshot,
  after: Snapshot,
  preview: ApprovedPreview,
) {
  assert.deepEqual(
    after.skus,
    before.skus.map((sku) => {
      const item = preview.skuChanges.find(
        (row) => row.id === sku.id,
      );

      return item
        ? { ...sku, useType: item.afterUseType }
        : sku;
    }),
  );
}

/** Kiểm tra danh sách tình huống của từng sản phẩm, kể cả sản phẩm phải giữ nguyên. */
function checkProductChanges(
  before: Snapshot,
  after: Snapshot,
  preview: ApprovedPreview,
) {
  assert.deepEqual(
    after.products,
    before.products.map((product) => {
      const item = preview.productChanges.find(
        (row) => row.productId === product.id,
      );

      return item
        ? { ...product, scenarios: item.afterScenarios }
        : product;
    }),
  );
}

/** Đối chiếu nội dung phiên bản đầu tiên và bản ghi phát hành với đúng tài khoản quản trị. */
function checkPublished(
  state: Snapshot,
  preview: ApprovedPreview,
) {
  assert.equal(state.rulesets.length, 1);
  assert.equal(state.logs.length, 1);

  const ruleSet = state.rulesets[0];
  const log = state.logs[0];

  assert.equal(ruleSet.version, 1);
  assert.equal(ruleSet.status, 'PUBLISHED');
  assert.equal(
    ruleSet.createdById,
    APPROVED_ADMIN_ID,
  );
  assert.ok(ruleSet.publishedAt);

  assert.deepEqual(
    ruleSet.rules,
    preview.proposedRuleSet.rules,
  );

  assert.equal(log.ruleSetId, ruleSet.id);
  assert.equal(log.actorId, APPROVED_ADMIN_ID);
  assert.equal(log.action, 'PUBLISH');
}

/** Chỉ tạo dữ liệu nền khi các bảng thử đều rỗng để tránh trộn với dữ liệu của lần chạy khác. */
async function setup(
  db: PrismaClient,
  preview: ApprovedPreview,
) {
  const counts = await Promise.all([
    db.user.count(),
    db.category.count(),
    db.product.count(),
    db.sku.count(),
    db.ruleSet.count(),
    db.ruleChangeLog.count(),
  ]);

  assert.ok(
    counts.every((n) => n === 0),
    'Test database must start empty. Stop.',
  );

  await db.$transaction(async (tx) => {
    await tx.user.create({
      data: {
        id: APPROVED_ADMIN_ID,
        email: 'kit-test@example.invalid',
        passwordHash: 'local-test-not-for-login',
        fullName: 'Isolated Kit Test Admin',
        role: 'ADMIN',
        isActive: true,
      },
    });

    const category = await tx.category.create({
      data: {
        code: 'P4-TEST',
        name: 'P4 PostgreSQL Test',
      },
    });

    for (const item of preview.skuChanges) {
      const reviewedProduct =
        preview.productChanges.find(
          (row) => row.skuCode === item.code,
        );

      const product = await tx.product.create({
        data: {
          id:
            reviewedProduct?.productId ??
            `local-product-${item.code}`,
          slug: `local-${item.code.toLowerCase()}`,
          name:
            reviewedProduct?.productName ??
            `Test product ${item.code}`,
          categoryId: category.id,
          scenarios: (
            reviewedProduct?.beforeScenarios ??
            ['PICNIC', 'BEACH']
          ) as Prisma.ProductCreateInput['scenarios'],
          status: 'ACTIVE',
        },
      });

      await tx.sku.create({
        data: {
          id: item.id,
          code: item.code,
          productId: product.id,
          color: 'Test',
          useType: item.beforeUseType,
          ...item.unchanged,
          status: 'ACTIVE',
        },
      });
    }
  });

  console.log('Minimal local fixture created.');
}

type Stage = 'SKU' | 'PRODUCT' | 'RULESET';

/** Chèn lỗi sau bước ghi được chỉ định để kiểm tra tính toàn vẹn của giao dịch. */
function injectFailure(
  tx: Prisma.TransactionClient,
  stage: Stage,
  onFailure: () => Promise<void>,
) {
  let skuWrites = 0;
  let productWrites = 0;

  /** Ghi nhận trạng thái ngay trước khi phát sinh lỗi buộc giao dịch hoàn tác. */
  const fail = async () => {
    await onFailure();
    throw new Error(`INJECTED_AFTER_${stage}`);
  };

  return new Proxy(tx, {
    /** Chỉ can thiệp thao tác ghi SKU, sản phẩm và bộ quy tắc trong giao dịch đang thử. */
    get(target, key) {
      if (key === 'sku') {
        return new Proxy(target.sku, {
          /** Phát sinh lỗi sau lần cập nhật SKU thứ ba nếu ca đang kiểm tra bước này. */
          get(delegate, method) {
            if (method === 'update') {
              return async (
                args: Prisma.SkuUpdateArgs,
              ) => {
                const result =
                  await delegate.update(args);

                skuWrites += 1;

                if (
                  stage === 'SKU' &&
                  skuWrites === 3
                ) {
                  await fail();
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

      if (key === 'product') {
        return new Proxy(target.product, {
          /** Dừng sau lần sửa sản phẩm thứ hai để kiểm tra cả các thay đổi SKU trước đó. */
          get(delegate, method) {
            if (method === 'update') {
              return async (
                args: Prisma.ProductUpdateArgs,
              ) => {
                const result =
                  await delegate.update(args);

                productWrites += 1;

                if (
                  stage === 'PRODUCT' &&
                  productWrites === 2
                ) {
                  await fail();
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

      if (key === 'ruleSet') {
        return new Proxy(target.ruleSet, {
          /** Gây lỗi ngay sau khi tạo phiên bản quy tắc để kiểm tra khả năng hoàn tác toàn bộ. */
          get(delegate, method) {
            if (method === 'create') {
              return async (
                args: Prisma.RuleSetCreateArgs,
              ) => {
                const result =
                  await delegate.create(args);

                if (stage === 'RULESET') {
                  await fail();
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

      const value = Reflect.get(target, key);

      return typeof value === 'function'
        ? value.bind(target)
        : value;
    },
  });
}

/** So sánh dữ liệu trước khi ghi, trong lúc ghi và sau khi hoàn tác bằng một kết nối mới. */
async function testRollback(
  db: PrismaClient,
  preview: ApprovedPreview,
  stage: Stage,
  testId: string,
) {
  const before = await freshSnapshot();

  let inside: Snapshot | undefined;

  await assert.rejects(
    db.$transaction(async (tx) => {
      const wrapped = injectFailure(
        tx,
        stage,
        async () => {
          inside = await snapshot(tx);

          checkSkuChanges(
            before,
            inside,
            preview,
          );

          if (stage === 'SKU') {
            assert.deepEqual(
              inside.products,
              before.products,
            );
          } else {
            checkProductChanges(
              before,
              inside,
              preview,
            );
          }

          if (stage === 'RULESET') {
            checkPublished(inside, preview);
          } else {
            assert.deepEqual(
              inside.rulesets,
              before.rulesets,
            );

            assert.deepEqual(
              inside.logs,
              before.logs,
            );
          }
        },
      );

      return applyKitP4(
        wrapped,
        preview,
        APPROVED_ADMIN_ID,
      );
    }, options),
    new RegExp(`INJECTED_AFTER_${stage}`),
  );

  assert.ok(
    inside,
    'Actual successful writes were not observed',
  );

  const after = await freshSnapshot();

  assert.deepEqual(
    after,
    before,
    'Rollback snapshot mismatch',
  );

  record({
    testId,
    status: 'PASS',
    injectedError: `INJECTED_AFTER_${stage}`,
    before,
    insideTransaction: inside,
    afterFreshConnection: after,
    snapshotsEqual: true,
  });

  console.log(
    `${testId} PASS: rollback after ${stage}`,
  );
}

/** Lấy mã tiến trình PostgreSQL của phiên hiện tại để theo dõi phiên nào phải chờ khóa. */
async function backendPid(
  tx: Prisma.TransactionClient,
) {
  const rows = await tx.$queryRaw<
    { pid: number }[]
  >`SELECT pg_backend_pid() AS pid`;

  return rows[0].pid;
}

/** Hỏi PostgreSQL trong tối đa tám giây để xác nhận đúng tiến trình đang chặn phiên thử. */
async function waitForBlock(
  observer: PrismaClient,
  waitingPid: number,
  blockingPid: number,
) {
  const deadline = Date.now() + 8000;

  while (Date.now() < deadline) {
    const rows = await observer.$queryRaw<
      { blockers: number[] }[]
    >`
      SELECT pg_blocking_pids(
        ${waitingPid}::int
      ) AS blockers
    `;

    if (
      rows[0].blockers.includes(blockingPid)
    ) {
      return {
        waitingPid,
        blockingPid,
        blockers: rows[0].blockers,
        observedAt: new Date().toISOString(),
      };
    }

    await delay(100);
  }

  throw new Error(
    'Expected real PostgreSQL lock wait was not observed',
  );
}

/** Cho một phiên thay đổi quy tắc hoặc SKU và kiểm tra phiên còn lại từ chối áp dụng dữ liệu đã cũ. */
async function testConcurrency(
  db: PrismaClient,
  preview: ApprovedPreview,
  kind: 'RULESET' | 'SKU',
  testId: string,
) {
  const writer = client();
  const observer = client();

  const before = await freshSnapshot();

  let insideWriter: Snapshot | undefined;
  let lockEvidence: unknown;

  let pendingApply:
    | Promise<
        | { ok: true }
        | { ok: false; error: string }
      >
    | undefined;

  try {
    await writer.$transaction(async (tx) => {
      const writerPid = await backendPid(tx);

      if (kind === 'RULESET') {
        await tx.$queryRaw`
          SELECT 1::int AS locked
          FROM pg_advisory_xact_lock(704002)
        `;

        await tx.ruleSet.create({
          data: {
            version: 2,
            status: 'PUBLISHED',
            rules: preview.proposedRuleSet
              .rules as Prisma.InputJsonValue,
            createdById: APPROVED_ADMIN_ID,
            publishedAt: new Date(),
            logs: {
              create: {
                actorId: APPROVED_ADMIN_ID,
                action: 'PUBLISH',
              },
            },
          },
        });
      } else {
        await tx.sku.create({
          data: {
            id: 'p4-concurrent-extra-sku',
            code: 'P4-CONCURRENT-EXTRA',
            productId:
              preview.productChanges[0].productId,
            color: 'Test',
            price: 1000,
            stock: 1,
            reserved: 0,
            unit: 'Test',
            unitQty: 1,
            useType: 'test_extra',
            status: 'ACTIVE',
          },
        });
      }

      let resolvePid!: (pid: number) => void;
      let rejectPid!: (reason: unknown) => void;

      const applyPidPromise =
        new Promise<number>((resolve, reject) => {
          resolvePid = resolve;
          rejectPid = reject;
        });

      pendingApply = db.$transaction(
        async (applyTx) => {
          resolvePid(
            await backendPid(applyTx),
          );

          return applyKitP4(
            applyTx,
            preview,
            APPROVED_ADMIN_ID,
          );
        },
        options,
      ).then(
        () => ({ ok: true as const }),
        (error: unknown) => {
          rejectPid(error);

          return {
            ok: false as const,
            error:
              error instanceof Error
                ? error.message
                : String(error),
          };
        },
      );

      const applyPid = await applyPidPromise;

      assert.notEqual(
        applyPid,
        writerPid,
        'Expected two independent connections',
      );

      lockEvidence = await waitForBlock(
        observer,
        applyPid,
        writerPid,
      );

      insideWriter = await snapshot(tx);

      console.log(
        `${testId}: actual lock wait observed`,
      );

      // Khi hàm này kết thúc thành công, phiên ghi xác nhận giao dịch và nhả khóa.
    }, options);

    assert.ok(pendingApply);

    const result = await pendingApply;

    assert.equal(
      result.ok,
      false,
      'Apply unexpectedly succeeded',
    );

    if (result.ok) {
      throw new Error('Unexpected apply success');
    }

    assert.match(
      result.error,
      kind === 'RULESET'
        ? /already exists/
        : /Affected Product SKU scope changed/,
    );

    assert.ok(insideWriter);

    const after = await freshSnapshot();

    assert.deepEqual(
      after,
      insideWriter,
      'Apply altered concurrent writer data',
    );

    record({
      testId,
      status: 'PASS',
      before,
      lockEvidence,
      concurrentWriterState: insideWriter,
      applyError: result.error,
      afterFreshConnection: after,
      applyChangesCommitted: false,
    });

    console.log(
      `${testId} PASS: ${result.error}`,
    );

    // Chỉ xóa bản ghi đồng thời được tạo riêng trong ca kiểm thử này.
    if (kind === 'RULESET') {
      await db.$transaction(async (tx) => {
        const ruleSet =
          await tx.ruleSet.findUniqueOrThrow({
            where: { version: 2 },
          });

        await tx.ruleChangeLog.deleteMany({
          where: { ruleSetId: ruleSet.id },
        });

        await tx.ruleSet.delete({
          where: { id: ruleSet.id },
        });
      });
    } else {
      await db.sku.delete({
        where: {
          id: 'p4-concurrent-extra-sku',
        },
      });
    }

    assert.deepEqual(
      await freshSnapshot(),
      before,
      'Fixture was not restored',
    );
  } finally {
    if (pendingApply) {
      await pendingApply;
    }

    await writer.$disconnect();
    await observer.$disconnect();
  }
}

/** Đối chiếu số SKU, sản phẩm và quy tắc đã ghi thành công với bản xem trước được duyệt. */
async function testSuccess(
  db: PrismaClient,
  preview: ApprovedPreview,
) {
  const before = await freshSnapshot();

  const result = await db.$transaction(
    (tx) =>
      applyKitP4(
        tx,
        preview,
        APPROVED_ADMIN_ID,
      ),
    options,
  );

  const after = await freshSnapshot();

  checkSkuChanges(before, after, preview);
  checkProductChanges(before, after, preview);
  checkPublished(after, preview);

  assert.equal(result.updatedSkuCount, 3);
  assert.equal(result.updatedProductCount, 2);
  assert.equal(result.ruleCount, 21);

  record({
    testId: 'PG06',
    status: 'PASS',
    result,
    before,
    afterFreshConnection: after,
  });

  console.log(
    'PG06 PASS: exact scope committed locally',
  );
}

/** Xác nhận đúng cơ sở dữ liệu và tài khoản thử trước khi chạy các ca hoàn tác, ghi đồng thời và phát hành. */
async function main() {
  assert.equal(
    process.env.DATABASE_URL,
    LOCAL_URL,
    'DATABASE_URL must be the isolated local DB',
  );

  assert.equal(
    process.env.DIRECT_URL,
    LOCAL_URL,
    'DIRECT_URL must be the isolated local DB',
  );

  const preview = loadPreview();
  const db = client();

  try {
    const identity = await db.$queryRaw<
      {
        database: string;
        username: string;
        version: string;
      }[]
    >`
      SELECT
        current_database()::text AS database,
        current_user::text AS username,
        version()
    `;

    assert.equal(
      identity[0].database,
      'dayora_p4_isolated',
    );

    assert.equal(
      identity[0].username,
      'dayora_test',
    );

    record({
      environment: 'ISOLATED_LOCAL_POSTGRES',
      identity: identity[0],
      previewSha256: EXPECTED_SHA,
      isolationLevel: options.isolationLevel,
      sharedSupabaseUsed: false,
      fullSeedUsed: false,
    });

    await setup(db, preview);

    await testRollback(
      db, preview, 'SKU', 'PG01',
    );

    await testRollback(
      db, preview, 'PRODUCT', 'PG02',
    );

    await testRollback(
      db, preview, 'RULESET', 'PG03',
    );

    await testConcurrency(
      db, preview, 'RULESET', 'PG04',
    );

    await testConcurrency(
      db, preview, 'SKU', 'PG05',
    );

    await testSuccess(db, preview);

    record({
      summary: '6/6 PASS',
      sharedSupabaseUsed: false,
      completedAt: new Date().toISOString(),
    });

    console.log(
      'ALL POSTGRES TESTS: 6/6 PASS',
    );

    console.log(
      `Evidence: ${evidencePath}`,
    );
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  record({
    status: 'FAIL',
    error:
      error instanceof Error
        ? error.message
        : String(error),
  });

  console.error(error);
  process.exitCode = 1;
});
