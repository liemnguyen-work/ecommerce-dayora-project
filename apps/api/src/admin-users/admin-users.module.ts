/**
 * Đăng ký controller, dịch vụ và các phụ thuộc của mô-đun quản trị tài khoản.
 */


import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminUsersController } from './admin-users.controller.js';
import { AdminUsersService } from './admin-users.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [AdminUsersController],
  providers: [AdminUsersService],
})
export class AdminUsersModule {}
