/**
 * Đăng ký controller, dịch vụ và các phụ thuộc của mô-đun danh mục công khai.
 */

import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { CatalogController } from './catalog.controller.js';
import { CatalogQueryPipe } from './catalog-query.pipe.js';
import { CatalogService } from './catalog.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [CatalogController],
  providers: [CatalogService, CatalogQueryPipe],
  exports: [CatalogService],
})
export class CatalogModule {}
