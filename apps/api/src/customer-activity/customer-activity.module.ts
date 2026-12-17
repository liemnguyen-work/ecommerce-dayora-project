import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AiHistoryInterceptor } from './ai-history.interceptor.js';
import { CustomerActivityController } from './customer-activity.controller.js';
import { AdminAiHistoryController } from './admin-ai-history.controller.js';

/** Nối lịch sử AI, thông tin điểm và quyền truy cập vào ứng dụng. */
@Module({ imports: [AuthModule, PrismaModule], controllers: [CustomerActivityController, AdminAiHistoryController], providers: [{ provide: APP_INTERCEPTOR, useClass: AiHistoryInterceptor }] })
export class CustomerActivityModule {}
