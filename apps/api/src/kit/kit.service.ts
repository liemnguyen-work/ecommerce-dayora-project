
import {
  Inject,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  buildKitSnapshot,
  eligible,
  KitAdjustmentError,
} from './kit-engine';
import type { KitInput, KitRule } from './kit-engine';

@Injectable()
export class KitService {
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
  ) {}

  private async data() {
    const ruleset = await this.prisma.ruleSet.findFirst({
      where: {
        status: 'PUBLISHED',
      },
      orderBy: {
        version: 'desc',
      },
    });

    if (!ruleset || !Array.isArray(ruleset.rules)) {
      throw new ServiceUnavailableException(
        'Chưa có bộ quy tắc Kit được phát hành hợp lệ',
      );
    }

    const skus = await this.prisma.sku.findMany({
      where: {
        status: 'ACTIVE',
        product: {
          status: 'ACTIVE',
        },
      },
      select: {
        id: true,
        code: true,
        useType: true,
        capacityPeople: true,
        unitQty: true,
        unit: true,
        price: true,
        salePrice: true,
        stock: true,
        reserved: true,
        status: true,
        product: {
          select: {
            name: true,
            status: true,
            scenarios: true,
          },
        },
      },
    });

    return {
      rules: ruleset.rules,
      skus: skus.map((sku) => ({
        ...sku,
        scenarios: sku.product.scenarios,
      })),
      version: ruleset.version,
    };
  }

  private normalizeRules(rawRules: unknown[]): KitRule[] {
    return rawRules.map((rawRule) => {
      if (
        typeof rawRule !== 'object' ||
        rawRule === null ||
        Array.isArray(rawRule)
      ) {
        throw new ServiceUnavailableException(
          'Dữ liệu quy tắc Kit không hợp lệ',
        );
      }

      const rule = rawRule as Record<string, unknown>;

      const {
        scenario,
        useType,
        essential,
        mode,
        perPerson,
      } = rule;

      if (
        typeof scenario !== 'string' ||
        !['PICNIC', 'DATE', 'BEACH'].includes(scenario) ||
        typeof useType !== 'string' ||
        useType.trim().length === 0 ||
        typeof essential !== 'boolean' ||
        (mode !== 'shared' && mode !== 'per_person') ||
        typeof perPerson !== 'number' ||
        !Number.isFinite(perPerson) ||
        perPerson <= 0
      ) {
        throw new ServiceUnavailableException(
          'Dữ liệu quy tắc Kit không hợp lệ',
        );
      }

      return {
        id: `${scenario}:${useType}`,
        scenario,
        useType,
        kind: essential ? 'ESSENTIAL' : 'OPTIONAL',
        mode: mode === 'shared' ? 'shared' : 'personal',
        perPerson,
        unit: typeof rule.unit === 'string' ? rule.unit : undefined,
      };
    });
  }

  async build(input: KitInput) {
    const data = await this.data();
    const shippingRate = await this.prisma.shippingRate.findUnique({ where: { zone: 'HCM_OUTER' } });
    if (!shippingRate) throw new ServiceUnavailableException('Shipping rate unavailable');
    const rules = this.normalizeRules(data.rules);

    try {
      const result = buildKitSnapshot(
        input,
        rules,
        data.skus,
        shippingRate,
      );

      return {
        ...result,
        ruleSetVersion: data.version,
        lines: result.lines.map((line) => ({
          ...line,
          essential: rules.some(
            (rule) =>
              rule.id === line.ruleId &&
              rule.kind === 'ESSENTIAL',
          ),
        })),
      };
    } catch (error) {
      if (error instanceof KitAdjustmentError) {
        throw new UnprocessableEntityException({
          message: error.message,
          ruleId: error.ruleId,
          ...(error.overBy !== undefined ? { overBy: error.overBy } : {}),
        });
      }

      throw error;
    }
  }

  async options(scenario: string, id: string) {
    const data = await this.data();
    const rules = this.normalizeRules(data.rules);

    const rule = rules.find(
      (item) =>
        item.scenario === scenario &&
        item.id === id,
    );

    if (!rule) {
      throw new NotFoundException(
        'Không tìm thấy quy tắc Kit',
      );
    }

    const eligibleIds = new Set(
      eligible(rule, data.skus).map((sku) => sku.id),
    );

    return data.skus
      .filter((sku) => eligibleIds.has(sku.id))
      .sort((a, b) => {
        const priceA = a.salePrice ?? a.price;
        const priceB = b.salePrice ?? b.price;

        return (
          priceA - priceB ||
          a.code.localeCompare(b.code)
        );
      })
      .map((sku) => ({
        id: sku.id,
        code: sku.code,
        name: sku.product.name,
        unit: sku.unit,
        unitQty: sku.unitQty,
        capacityPeople: sku.capacityPeople,
        price: sku.salePrice ?? sku.price,
        availableStock: sku.stock - sku.reserved,
      }));
  }
}
