/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import { Controller, Get, Param, Query } from '@nestjs/common';
import { CatalogQueryPipe } from './catalog-query.pipe.js';
import type { CatalogQuery } from './catalog-query.pipe.js';
import { CatalogService } from './catalog.service.js';

@Controller()
export class CatalogController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(private readonly catalog: CatalogService) {}

  /**
   * Tiếp nhận yêu cầu: kết hợp điều kiện sản phẩm và SKU, xếp hạng theo yêu cầu rồi giới hạn kết
   * quả sau khi lọc.
   */
  @Get('products')
  list(@Query(CatalogQueryPipe) query: CatalogQuery) {
    return this.catalog.list(query);
  }

  /**
   * Tiếp nhận yêu cầu: tìm sản phẩm hoạt động theo slug, lấy SKU và các sản phẩm cùng nhóm rồi
   * chuẩn hóa dữ liệu trả về.
   */
  @Get('products/:slug')
  detail(@Param('slug') slug: string) {
    return this.catalog.detail(slug);
  }

  /**
   * Tiếp nhận yêu cầu: chỉ trả nhóm có sản phẩm và SKU đang hoạt động để bộ lọc công khai có dữ
   * liệu sử dụng được.
   */
  @Get('categories')
  categories() {
    return this.catalog.categories();
  }
}
