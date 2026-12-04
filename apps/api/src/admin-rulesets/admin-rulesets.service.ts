import {
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

type CreateRuleSetInput = {
  fromVersion?: number;
  note?: string;
};

@Injectable()
export class AdminRuleSetsService {
  constructor(
    @Inject(PrismaService)
    private readonly prisma: PrismaService,
  ) {}

  async create(dto: CreateRuleSetInput, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(704002)
      `;

      const source =
        dto.fromVersion !== undefined
          ? await tx.ruleSet.findUnique({
              where: {
                version: dto.fromVersion,
              },
            })
          : await tx.ruleSet.findFirst({
              where: {
                status: 'PUBLISHED',
              },
              orderBy: {
                version: 'desc',
              },
            });

      if (!source) {
        throw new NotFoundException(
          'Không tìm thấy bộ quy tắc nguồn',
        );
      }

      const latest = await tx.ruleSet.aggregate({
        _max: {
          version: true,
        },
      });

      const version = (latest._max.version ?? 0) + 1;

      return tx.ruleSet.create({
        data: {
          version,
          status: 'DRAFT',
          rules: source.rules as Prisma.InputJsonValue,
          note: dto.note,
          createdById: actorId,
          logs: {
            create: {
              actorId,
              action: 'CREATE_DRAFT',
              diff: {
                fromVersion: source.version,
              },
            },
          },
        },
      });
    });
  }
}
