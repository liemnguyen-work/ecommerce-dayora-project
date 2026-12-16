/**
 * Đăng ký controller, dịch vụ và các phụ thuộc của mô-đun giỏ hàng.
 */

import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CartController } from './cart.controller.js';
import { CartService } from './cart.service.js';
import { CatalogModule } from '../catalog/catalog.module.js';
import { CartRecommendationsController } from './cart-recommendations.controller.js';

@Module({
  imports: [PrismaModule, AuthModule, CatalogModule],
  controllers: [CartController, CartRecommendationsController],
  providers: [CartService],
  exports: [CartService],
})
export class CartModule {}
