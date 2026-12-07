import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { DashboardQueryDto } from './admin-dashboard.dto.js';

const day = 86_400_000;
const offset = 7 * 3_600_000;

function parseDate(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new BadRequestException('Ngày không hợp lệ');
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new BadRequestException('Ngày không hợp lệ');
  }
  return date.getTime();
}

@Injectable()
export class AdminDashboardService {
  constructor(private readonly prisma: PrismaService) { }

  async dashboard(query: DashboardQueryDto) {
    const today = new Date(Date.now() + offset)
      .toISOString()
      .slice(0, 10);

    const end = parseDate(query.to ?? today);

    const start = query.from !== undefined
      ? parseDate(query.from)
      : end - 29 * day;

    if (start > end) {
      throw new BadRequestException('Khoảng ngày không hợp lệ');
    }
    // TODO: Tổng hợp chỉ số D10 tại bước #265.
  }
}
