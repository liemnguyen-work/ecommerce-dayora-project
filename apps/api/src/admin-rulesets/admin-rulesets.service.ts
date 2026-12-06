import {
  Inject,
  Injectable,
  NotFoundException,
  ConflictException,
  UnprocessableEntityException,
} from '@nestjs/common';

import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

import { validateRules } from './validate-rules.js';

type UpdateRuleSetInput = {
  rules: unknown;
  note?: string;
};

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

  async update(
    id: string,
    dto: UpdateRuleSetInput,
    actorId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(704002)
      `;

      const current = await tx.ruleSet.findUnique({
        where: { id },
      });

      if (!current) {
        throw new NotFoundException(
          'Không tìm thấy bộ quy tắc',
        );
      }

      if (current.status !== 'DRAFT') {
        throw new ConflictException(
          'Chỉ có thể sửa bản nháp DRAFT',
        );
      }

      const errors = validateRules(dto.rules);

      if (errors.length > 0) {
        throw new UnprocessableEntityException({
          message: 'Dữ liệu quy tắc không hợp lệ',
          errors,
        });
      }

      const nextRules =
        dto.rules as Prisma.InputJsonValue;

      const updated = await tx.ruleSet.update({
        where: { id },
        data: {
          rules: nextRules,
          note: dto.note,
        },
      });

      await tx.ruleChangeLog.create({
        data: {
          ruleSetId: id,
          actorId,
          action: 'UPDATE',
          diff: {
            before: current.rules,
            after: nextRules,
          },
        },
      });

      return updated;
    });
  }

  async publish(id: string, actorId: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$executeRaw`
        SELECT pg_advisory_xact_lock(704002)
      `;

      const current = await tx.ruleSet.findUnique({
        where: { id },
      });

      if (!current) {
        throw new NotFoundException(
          'Không tìm thấy bộ quy tắc',
        );
      }

      if (current.status !== 'DRAFT') {
        throw new ConflictException(
          'Chỉ được phát hành bản nháp DRAFT',
        );
      }

      const errors = validateRules(current.rules);

      if (errors.length > 0) {
        throw new UnprocessableEntityException({
          message: 'Dữ liệu quy tắc không hợp lệ',
          errors,
        });
      }

      await tx.ruleSet.updateMany({
        where: {
          status: 'PUBLISHED',
        },
        data: {
          status: 'ARCHIVED',
        },
      });

      const published = await tx.ruleSet.update({
        where: { id },
        data: {
          status: 'PUBLISHED',
          publishedAt: new Date(),
        },
      });

      await tx.ruleChangeLog.create({
        data: {
          ruleSetId: id,
          actorId,
          action: 'PUBLISH',
        },
      });

      return published;
    });
  }

  async list() {
    const ruleSets = await this.prisma.ruleSet.findMany({
      orderBy: { version: 'desc' },
    });

    return ruleSets.map((ruleSet) => ({
      ...ruleSet,
      ruleCount: Array.isArray(ruleSet.rules)
        ? ruleSet.rules.length
        : 0,
    }));
  }

  async detail(id: string) {
    const ruleSet = await this.prisma.ruleSet.findUnique({
      where: { id },
      include: {
        logs: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!ruleSet) {
      throw new NotFoundException(
        'Không tìm thấy bộ quy tắc',
      );
    }

    return {
      ...ruleSet,
      ruleCount: Array.isArray(ruleSet.rules)
        ? ruleSet.rules.length
        : 0,
    };
  }
}
