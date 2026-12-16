/**
 * Đăng ký controller, dịch vụ và các phụ thuộc của mô-đun quản trị phiên bản quy tắc.
 */

import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AdminRuleSetsController } from './admin-rulesets.controller.js';
import { AdminRuleSetsService } from './admin-rulesets.service.js';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [AdminRuleSetsController],
  providers: [AdminRuleSetsService],
})
export class AdminRuleSetsModule {}
