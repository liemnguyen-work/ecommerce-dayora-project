import { describe, expect, it, vi } from 'vitest';
import { ServiceUnavailableException } from '@nestjs/common';
import { KitService } from './kit.service';
import type { PrismaService } from '../prisma/prisma.service';

function setup(ruleset: unknown, skus: unknown[] = []) {
  const prisma = {
    ruleSet: {
      findFirst: vi.fn().mockResolvedValue(ruleset),
    },
    sku: {
      findMany: vi.fn().mockResolvedValue(skus),
    },
  };

  const service = new KitService(
    prisma as unknown as PrismaService,
  );

  return { prisma, service };
}

describe('KitService.data', () => {
  it('returns 503 when no published RuleSet exists', async () => {
    const { prisma, service } = setup(null);

    await expect(service['data']()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );

    expect(prisma.sku.findMany).not.toHaveBeenCalled();
  });

  it('returns 503 when rules is not an array', async () => {
    const { service } = setup({
      version: 1,
      rules: {},
    });

    await expect(service['data']()).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });

  it('queries the latest published RuleSet', async () => {
    const { prisma, service } = setup({
      version: 3,
      rules: [],
    });

    await service['data']();

    expect(prisma.ruleSet.findFirst).toHaveBeenCalledWith({
      where: {
        status: 'PUBLISHED',
      },
      orderBy: {
        version: 'desc',
      },
    });
  });

  it('queries only active SKUs and active products', async () => {
    const { prisma, service } = setup({
      version: 1,
      rules: [],
    });

    await service['data']();

    expect(prisma.sku.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          status: 'ACTIVE',
          product: {
            status: 'ACTIVE',
          },
        },
      }),
    );
  });

  it('returns rules, skus and the published version', async () => {
    const rules = [
      {
        scenario: 'PICNIC',
        useType: 'seating',
        mode: 'shared',
        perPerson: 1,
        essential: true,
      },
    ];

    const skus = [
      {
        id: 'sku-1',
        code: 'MAT-01',
        status: 'ACTIVE',
      },
    ];

    const { service } = setup(
      {
        version: 2,
        rules,
      },
      skus,
    );

    const result = await service['data']();

    expect(result).toEqual({
      rules,
      skus,
      version: 2,
    });
  });
});
