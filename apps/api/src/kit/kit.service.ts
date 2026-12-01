import {
  Inject,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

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
      skus,
      version: ruleset.version,
    };
  }
}
