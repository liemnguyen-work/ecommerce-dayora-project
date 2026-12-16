/**
 * Đăng ký controller, dịch vụ và các phụ thuộc của mô-đun Kit Builder và trợ lý AI.
 */


import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { KitController } from './kit.controller';
import { KitService } from './kit.service';
import { KitAiService } from './kit-ai.service';
import { KitAiRateLimitGuard } from './kit-ai-rate-limit.guard';

@Module({
  imports: [PrismaModule],
  controllers: [KitController],
  providers: [KitService, KitAiService, KitAiRateLimitGuard],
  exports: [KitService],
})
export class KitModule {}
