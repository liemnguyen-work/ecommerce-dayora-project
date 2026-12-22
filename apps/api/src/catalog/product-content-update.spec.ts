/** Kiểm tra bản xem trước của 26 sản phẩm và chặn cập nhật khi dữ liệu gốc đã thay đổi. */


import { describe, expect, it, vi } from 'vitest';

import {
  getProductContents,
} from '../../prisma/product-content.js';

import {
  createContentPreview,
  applyContentPreview,
  type ProductContentDatabase,
} from '../../prisma/update-product-content-core.js';

/** Dựng dữ liệu sản phẩm và truy vấn thử để đối chiếu các thay đổi mô tả, hướng dẫn trước khi ghi. */
function setup() {
  const contents = getProductContents();

  const rows = contents.map((content, index) => ({
    id: `product-${index + 1}`,
    slug: content.slug,
    name: content.name,
    description: null as string | null,
    guide: null as string | null,
  }));

  const findMany = vi.fn().mockImplementation(
    async () => structuredClone(rows),
  );

  const updateMany = vi.fn();

  const product = {
    findMany,
    updateMany,
  };

  const queryRaw = vi.fn().mockResolvedValue([]);

  const transaction = vi.fn().mockImplementation(
    async (
      callback: (client: {
        product: typeof product;
        $queryRaw: typeof queryRaw;
      }) => Promise<unknown>,
    ) => callback({
      product,
      $queryRaw: queryRaw,
    }),
  );

  const database = {
    product,
    $transaction: transaction,
  } as unknown as ProductContentDatabase;

  return {
    contents,
    rows,
    findMany,
      updateMany,
    transaction,
    queryRaw,
    database,
  };
}

describe('Product content update - PRJ-P6-BD2-1.2', () => {

  it('locks target products before updating content', async () => {
    const {
      database,
      queryRaw,
      updateMany,
    } = setup();

    const preview = await createContentPreview(
      database,
      'local-test',
    );

    updateMany.mockResolvedValue({ count: 1 });

    await applyContentPreview(
      database,
      preview,
      'local-test',
    );

    expect(queryRaw).toHaveBeenCalledTimes(1);

    expect(
      queryRaw.mock.invocationCallOrder[0],
    ).toBeLessThan(
      updateMany.mock.invocationCallOrder[0],
    );

    const sqlParts = queryRaw.mock.calls[0][0];

    expect(
      Array.from(sqlParts).join(' '),
    ).toContain('FOR UPDATE');
  });
  it('contains exactly 26 unique product slugs', () => {
    const contents = getProductContents();

    expect(contents).toHaveLength(26);

    expect(
      new Set(contents.map((item) => item.slug)).size,
    ).toBe(26);

    for (const item of contents) {
      expect(item.description.trim()).not.toBe('');
      expect(item.guide.trim()).not.toBe('');
    }

    expect(
      contents.some(
        (item) =>
          item.slug === 'tham-picnic-gap-gon-2-nguoi',
      ),
    ).toBe(true);
  });

  it('creates read-only preview with before and after content', async () => {
    const {
      database,
      updateMany,
      transaction,
    } = setup();

    const preview = await createContentPreview(
      database,
      'local-test',
    );

    expect(preview.target).toBe('local-test');
    expect(preview.products).toHaveLength(26);

    expect(preview.products[0].before).toEqual({
      description: null,
      guide: null,
    });

    expect(
      preview.products[0].after.description,
    ).toBeTruthy();

    expect(
      preview.products[0].after.guide,
    ).toBeTruthy();

    expect(updateMany).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });

  it('stops preview if a required product is missing', async () => {
    const {
      database,
      rows,
      updateMany,
    } = setup();

    rows.pop();

    await expect(
      createContentPreview(database, 'local-test'),
    ).rejects.toThrow(/Product count mismatch/);

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('stops preview if a product name does not match', async () => {
    const {
      database,
      rows,
      updateMany,
    } = setup();

    rows[0].name = 'Unexpected product';

    await expect(
      createContentPreview(database, 'local-test'),
    ).rejects.toThrow(/Product identity mismatch/);

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('updates exactly description and guide in one transaction', async () => {
    const {
      database,
      updateMany,
      transaction,
    } = setup();

    const preview = await createContentPreview(
      database,
      'local-test',
    );

    updateMany.mockResolvedValue({ count: 1 });

    const result = await applyContentPreview(
      database,
      preview,
      'local-test',
    );

    expect(result).toEqual({
      updated: 26,
      unchanged: 0,
    });

    expect(transaction).toHaveBeenCalledTimes(1);
    expect(updateMany).toHaveBeenCalledTimes(26);

    const first = preview.products[0];

    expect(updateMany).toHaveBeenCalledWith({
      where: {
        id: first.id,
        slug: first.slug,
        name: first.name,
        description: first.before.description,
        guide: first.before.guide,
      },
      data: {
        description: first.after.description,
        guide: first.after.guide,
      },
    });

    expect(transaction).toHaveBeenCalledWith(
      expect.any(Function),
      {
        isolationLevel: 'Serializable',
        maxWait: 10000,
        timeout: 60000,
      },
    );
  });

  it('stops apply when content changed after preview', async () => {
    const {
      database,
      rows,
      updateMany,
    } = setup();

    const preview = await createContentPreview(
      database,
      'local-test',
    );

    rows[0].description = 'Edited by another admin';

    await expect(
      applyContentPreview(
        database,
        preview,
        'local-test',
      ),
    ).rejects.toThrow(/Product changed after preview/);

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('stops apply when product identity changed', async () => {
    const {
      database,
      rows,
      updateMany,
    } = setup();

    const preview = await createContentPreview(
      database,
      'local-test',
    );

    rows[0].id = 'replacement-product';

    await expect(
      applyContentPreview(
        database,
        preview,
        'local-test',
      ),
    ).rejects.toThrow(/Product changed after preview/);

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('rejects a preview belonging to another target', async () => {
    const {
      database,
      updateMany,
      transaction,
    } = setup();

    const preview = await createContentPreview(
      database,
      'local-test',
    );

    await expect(
      applyContentPreview(
        database,
        preview,
        'another-target',
      ),
    ).rejects.toThrow(/database target mismatch/);

    expect(updateMany).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });

  it('rejects modified preview content', async () => {
    const {
      database,
      updateMany,
      transaction,
    } = setup();

    const preview = await createContentPreview(
      database,
      'local-test',
    );

    preview.products[0].after.description =
      'Unapproved description';

    await expect(
      applyContentPreview(
        database,
        preview,
        'local-test',
      ),
    ).rejects.toThrow(/Modified or invalid preview/);

    expect(updateMany).not.toHaveBeenCalled();
    expect(transaction).not.toHaveBeenCalled();
  });

  it('skips all writes when content is already correct', async () => {
    const {
      database,
      contents,
      rows,
      updateMany,
    } = setup();

    for (const row of rows) {
      const content = contents.find(
        (item) => item.slug === row.slug,
      )!;

      row.description = content.description;
      row.guide = content.guide;
    }

    const preview = await createContentPreview(
      database,
      'local-test',
    );

    await expect(
      applyContentPreview(
        database,
        preview,
        'local-test',
      ),
    ).resolves.toEqual({
      updated: 0,
      unchanged: 26,
    });

    expect(updateMany).not.toHaveBeenCalled();
  });

  it('aborts transaction if a conditional update fails', async () => {
    const {
      database,
      updateMany,
      transaction,
    } = setup();

    const preview = await createContentPreview(
      database,
      'local-test',
    );

    updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });

    await expect(
      applyContentPreview(
        database,
        preview,
        'local-test',
      ),
    ).rejects.toThrow(/Concurrent content change/);

    expect(transaction).toHaveBeenCalledTimes(1);
    expect(updateMany).toHaveBeenCalledTimes(2);
  });
});
