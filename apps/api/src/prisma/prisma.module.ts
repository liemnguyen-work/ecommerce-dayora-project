/**
 * Đăng ký controller, dịch vụ và các phụ thuộc của mô-đun truy cập cơ sở dữ liệu.
 */

import { Module } from '@nestjs/common';
import { PrismaService } from './prisma.service.js';

@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}
