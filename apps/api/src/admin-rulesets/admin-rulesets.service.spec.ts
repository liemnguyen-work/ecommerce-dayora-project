/** Kiểm tra vòng đời bộ quy tắc từ tạo bản nháp, ghi thay đổi đến phát hành và lưu trữ bản cũ. */

import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';

const actorId = 'admin-1';

const rules = [
  {
    scenario: 'PICNIC',
    useType: 'seating',
    essential: true,
    mode: 'shared',
    perPerson: 1,
    unit: 'người',
  },
  {
    scenario: 'DATE',
    useType: 'seating',
    essential: true,
    mode: 'shared',
    perPerson: 1,
    unit: 'người',
  },
  {
    scenario: 'BEACH',
    useType: 'seating',
    essential: true,
    mode: 'shared',
    perPerson: 1,
    unit: 'người',
  },
];

const published = {
  id: 'ruleset-1',
  version: 1,
  status: 'PUBLISHED',
  rules,
};

const draft = {
  id: 'ruleset-2',
  version: 2,
  status: 'DRAFT',
  rules,
};

/** Mô phỏng phiên bản đã phát hành và các thao tác ghi trong giao dịch quản trị quy tắc. */
function fixture() {
  const tx = {
    ruleSet: {
      aggregate: vi.fn().mockResolvedValue({
        _max: { version: 2 },
      }),
      findFirst: vi.fn().mockResolvedValue(published),
      findUnique: vi.fn().mockResolvedValue(draft),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    ruleChangeLog: {
      create: vi.fn().mockResolvedValue({ id: 'log-1' }),
    },
    $queryRaw: vi.fn().mockResolvedValue([]),
    $executeRaw: vi.fn().mockResolvedValue(0),
  };

  return {
    ...tx,
    $transaction: vi.fn(
      async (callback: (client: typeof tx) => unknown) =>
        callback(tx),
    ),
  };
}

/** Ghép dịch vụ với một bộ dữ liệu giả lập riêng để các ca không dùng chung lịch sử truy vấn. */
async function setup() {
  const prisma = fixture();

  const { AdminRuleSetsService } = await import(
    './admin-rulesets.service.js'
  );

  const service = new AdminRuleSetsService(prisma as never);

  return { prisma, service };
}

describe('AdminRuleSetsService - PRJ-P4-BD2-2', () => {
  it('tạo draft từ bản hiện hành, version tăng và có log', async () => {
    const { prisma, service } = await setup();

    prisma.ruleSet.create.mockResolvedValue({
      ...draft,
      id: 'ruleset-3',
      version: 3,
    });

    const result = await service.create({}, actorId);

    expect(result).toMatchObject({
      version: 3,
      status: 'DRAFT',
      rules: published.rules,
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);

    expect(prisma.ruleSet.aggregate).toHaveBeenCalledWith({
      _max: { version: true },
    });

    expect(prisma.ruleSet.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { status: 'PUBLISHED' },
        orderBy: { version: 'desc' },
      }),
    );

    expect(prisma.ruleSet.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          version: 3,
          status: 'DRAFT',
          rules: published.rules,
          createdById: actorId,
          logs: {
            create: {
              actorId,
              action: 'CREATE_DRAFT',
              diff: { fromVersion: 1 },
            },
          },
        }),
      }),
    );
  });

  it('không tạo draft khi không có bản nguồn', async () => {
    const { prisma, service } = await setup();

    prisma.ruleSet.findFirst.mockResolvedValue(null);

    await expect(
      service.create({}, actorId),
    ).rejects.toMatchObject({
      status: 404,
    });

    expect(prisma.ruleSet.create).not.toHaveBeenCalled();
    expect(prisma.ruleChangeLog.create).not.toHaveBeenCalled();
  });

  it('sửa draft hợp lệ và lưu diff', async () => {
    const { prisma, service } = await setup();

    const nextRules = rules.map((rule, index) =>
      index === 0
        ? { ...rule, perPerson: 2 }
        : { ...rule },
    );

    prisma.ruleSet.findUnique.mockResolvedValue(draft);

    prisma.ruleSet.update.mockResolvedValue({
      ...draft,
      rules: nextRules,
    });

    const result = await service.update(
      draft.id,
      { rules: nextRules },
      actorId,
    );

    expect(result).toMatchObject({
      id: draft.id,
      status: 'DRAFT',
      rules: nextRules,
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);

    expect(prisma.ruleSet.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: draft.id,
        }),
        data: expect.objectContaining({
          rules: nextRules,
        }),
      }),
    );

    expect(prisma.ruleChangeLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ruleSetId: draft.id,
          actorId,
          action: 'UPDATE',
          diff: {
            before: draft.rules,
            after: nextRules,
          },
        }),
      }),
    );
  });

  it('trả 422 và vị trí lỗi cho dữ liệu sai', async () => {
    const { prisma, service } = await setup();

    const invalidRules = rules.map((rule, index) =>
      index === 0
        ? { ...rule, perPerson: -1 }
        : { ...rule },
    );

    prisma.ruleSet.findUnique.mockResolvedValue(draft);

    await expect(
      service.update(
        draft.id,
        { rules: invalidRules },
        actorId,
      ),
    ).rejects.toMatchObject({
      status: 422,
      response: expect.objectContaining({
        errors: expect.arrayContaining([
          expect.objectContaining({
            path: 'rules[0].perPerson',
            message: expect.any(String),
          }),
        ]),
      }),
    });

    expect(prisma.ruleSet.update).not.toHaveBeenCalled();
    expect(prisma.ruleSet.updateMany).not.toHaveBeenCalled();
    expect(prisma.ruleChangeLog.create).not.toHaveBeenCalled();
  });

  it('publish archive bản cũ và ghi log', async () => {
    const { prisma, service } = await setup();

    prisma.ruleSet.findUnique.mockResolvedValue(draft);

    prisma.ruleSet.update.mockResolvedValue({
      ...draft,
      status: 'PUBLISHED',
      publishedAt: new Date(),
    });

    const result = await service.publish(
      draft.id,
      actorId,
    );

    expect(result).toMatchObject({
      id: draft.id,
      status: 'PUBLISHED',
      publishedAt: expect.any(Date),
    });

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);

    expect(prisma.ruleSet.updateMany).toHaveBeenCalledWith({
      where: { status: 'PUBLISHED' },
      data: { status: 'ARCHIVED' },
    });

    expect(prisma.ruleSet.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: draft.id,
        }),
        data: expect.objectContaining({
          status: 'PUBLISHED',
          publishedAt: expect.any(Date),
        }),
      }),
    );

    expect(prisma.ruleChangeLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          ruleSetId: draft.id,
          actorId,
          action: 'PUBLISH',
        }),
      }),
    );

    const archiveOrder =
      prisma.ruleSet.updateMany.mock.invocationCallOrder[0];

    const publishOrder =
      prisma.ruleSet.update.mock.invocationCallOrder[0];

    const logOrder =
      prisma.ruleChangeLog.create.mock.invocationCallOrder[0];

    expect(archiveOrder).toBeLessThan(publishOrder);
    expect(publishOrder).toBeLessThan(logOrder);
  });

  it('không sửa bản đã phát hành', async () => {
    const { prisma, service } = await setup();

    for (const status of ['PUBLISHED', 'ARCHIVED']) {
      prisma.ruleSet.findUnique.mockResolvedValue({
        ...published,
        status,
      });

      await expect(
        service.update(
          published.id,
          { rules },
          actorId,
        ),
      ).rejects.toMatchObject({
        status: 409,
      });
    }

    expect(prisma.ruleSet.update).not.toHaveBeenCalled();
    expect(prisma.ruleSet.updateMany).not.toHaveBeenCalled();
    expect(prisma.ruleChangeLog.create).not.toHaveBeenCalled();
  });
});
