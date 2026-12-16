/**
 * Lập bản xem trước và áp dụng nội dung sản phẩm với cơ chế đối chiếu dữ liệu gốc.
 */

import {
  Prisma,
  type PrismaClient,
} from '../src/generated/prisma/client.js';

import {
  EXPECTED_PRODUCT_COUNT,
  getProductContents,
} from './product-content.js';

export type ProductContentDatabase = Pick<
  PrismaClient,
  'product' | '$transaction'
>;

type ContentReader = Pick<
  Prisma.TransactionClient,
  'product'
>;

type ContentValues = {
  description: string | null;
  guide: string | null;
};

type PreviewProduct = {
  id: string;
  slug: string;
  name: string;
  before: ContentValues;
  after: {
    description: string;
    guide: string;
  };
};

export type ContentPreview = {
  version: 1;
  target: string;
  createdAt: string;
  products: PreviewProduct[];
};

const productSelect = {
  id: true,
  slug: true,
  name: true,
  description: true,
  guide: true,
} satisfies Prisma.ProductSelect;

/**
 * So sánh mô tả và hướng dẫn để chỉ lập thay đổi cho nội dung thực sự khác.
 */
function sameContent(
  first: ContentValues,
  second: ContentValues,
): boolean {
  return (
    first.description === second.description &&
    first.guide === second.guide
  );
}

/**
 * Đọc các trường sản phẩm cần cho bước đối chiếu nội dung.
 */
async function readProducts(client: ContentReader) {
  const expected = getProductContents();

  const rows = await client.product.findMany({
    where: {
      slug: {
        in: expected.map((item) => item.slug),
      },
    },
    select: productSelect,
    orderBy: {
      slug: 'asc',
    },
  });

  if (rows.length !== EXPECTED_PRODUCT_COUNT) {
    throw new Error(
      `Product count mismatch: expected 26, found ${rows.length}`,
    );
  }

  const bySlug = new Map(
    rows.map((row) => [row.slug, row]),
  );

  const ids = new Set<string>();

  return expected.map((content) => {
    const row = bySlug.get(content.slug);

    if (!row || row.name !== content.name) {
      throw new Error(
        `Product identity mismatch: ${content.slug}`,
      );
    }

    if (!row.id || ids.has(row.id)) {
      throw new Error(
        `Invalid product ID: ${content.slug}`,
      );
    }

    ids.add(row.id);

    return row;
  });
}

/**
 * Lập danh sách nội dung trước/sau và thông tin đích để duyệt trước khi ghi.
 */
export async function createContentPreview(
  database: ProductContentDatabase,
  target: string,
): Promise<ContentPreview> {
  if (!target.trim()) {
    throw new Error('Database target is required');
  }

  const contents = getProductContents();
  const rows = await readProducts(database);

  const expected = new Map(
    contents.map((item) => [item.slug, item]),
  );

  const products = rows.map((row) => {
    const content = expected.get(row.slug);

    if (!content) {
      throw new Error(
        `Unexpected product: ${row.slug}`,
      );
    }

    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      before: {
        description: row.description,
        guide: row.guide,
      },
      after: {
        description: content.description,
        guide: content.guide,
      },
    };
  });

  return {
    version: 1,
    target,
    createdAt: new Date().toISOString(),
    products,
  };
}

/**
 * Kiểm tra cấu trúc và phạm vi bản xem trước, từ chối dữ liệu không đúng kế hoạch.
 */
export function validatePreview(
  preview: ContentPreview,
  target: string,
): void {
  if (
    !target.trim() ||
    !preview ||
    preview.version !== 1 ||
    preview.target !== target ||
    typeof preview.createdAt !== 'string' ||
    !Number.isFinite(Date.parse(preview.createdAt)) ||
    !Array.isArray(preview.products) ||
    preview.products.length !== EXPECTED_PRODUCT_COUNT
  ) {
    throw new Error(
      'Invalid preview or database target mismatch',
    );
  }

  const contents = getProductContents();

  const expected = new Map(
    contents.map((item) => [item.slug, item]),
  );

  const slugs = new Set<string>();
  const ids = new Set<string>();

  for (const entry of preview.products) {
    if (!entry || !entry.before || !entry.after) {
      throw new Error('Invalid preview entry');
    }

    const content = expected.get(entry.slug);

    if (
      !content ||
      content.name !== entry.name ||
      !sameContent(content, entry.after) ||
      typeof entry.id !== 'string' ||
      !entry.id ||
      slugs.has(entry.slug) ||
      ids.has(entry.id)
    ) {
      throw new Error(
        `Modified or invalid preview: ${entry.slug}`,
      );
    }

    for (const value of [
      entry.before.description,
      entry.before.guide,
    ]) {
      if (
        value !== null &&
        typeof value !== 'string'
      ) {
        throw new Error('Invalid backup content');
      }
    }

    slugs.add(entry.slug);
    ids.add(entry.id);
  }
}

/**
 * Đối chiếu lại nội dung hiện tại với bản đã duyệt trước khi ghi cập nhật trong giao dịch.
 */
export async function applyContentPreview(
  database: ProductContentDatabase,
  preview: ContentPreview,
  target: string,
): Promise<{
  updated: number;
  unchanged: number;
}> {
  validatePreview(preview, target);

  return database.$transaction(
    async (tx) => {
      const slugs = getProductContents().map(
        (item) => item.slug,
      );

      // Khóa các sản phẩm đích theo thứ tự ổn định để giảm nguy cơ khóa chéo.
      // Các khóa được giải phóng khi giao dịch kết thúc.
      await tx.$queryRaw`
        SELECT "id"
        FROM "public"."Product"
        WHERE "slug" IN (${Prisma.join(slugs)})
        ORDER BY "slug"
        FOR UPDATE
      `;

      const rows = await readProducts(tx);

      const bySlug = new Map(
        rows.map((row) => [row.slug, row]),
      );

      // Kiểm tra đủ 26 sản phẩm trước khi thực hiện lần ghi đầu tiên.
      for (const entry of preview.products) {
        const current = bySlug.get(entry.slug);

        if (
          !current ||
          current.id !== entry.id ||
          current.name !== entry.name ||
          !sameContent(current, entry.before)
        ) {
          throw new Error(
            `Product changed after preview: ${entry.slug}`,
          );
        }
      }

      let updated = 0;
      let unchanged = 0;

      for (const entry of preview.products) {
        if (sameContent(entry.before, entry.after)) {
          unchanged += 1;
          continue;
        }

        // So sánh trước khi ghi để giữ nguyên nội dung đã được cập nhật sau bản xem trước.
        const result = await tx.product.updateMany({
          where: {
            id: entry.id,
            slug: entry.slug,
            name: entry.name,
            description: entry.before.description,
            guide: entry.before.guide,
          },
          data: {
            description: entry.after.description,
            guide: entry.after.guide,
          },
        });

        if (result.count !== 1) {
          throw new Error(
            `Concurrent content change: ${entry.slug}`,
          );
        }

        updated += 1;
      }

      return { updated, unchanged };
    },
    {
      isolationLevel: 'Serializable',
      maxWait: 10000,
      timeout: 60000,
    },
  );
}
