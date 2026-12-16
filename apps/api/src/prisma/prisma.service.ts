/**
 * Quản lý vòng đời kết nối PostgreSQL qua Prisma Client được sinh từ schema.
 */

import {
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '../generated/prisma/client.js';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  /**
   * Mở kết nối database khi module khởi tạo để phát hiện lỗi cấu hình trước khi phục vụ yêu cầu.
   */
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  /**
   * Đóng kết nối Prisma khi ứng dụng dừng để giải phóng tài nguyên.
   */
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}