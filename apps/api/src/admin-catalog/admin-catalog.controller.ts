/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */


import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
   Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';

import {
  JwtAuthGuard,
  Roles,
  RolesGuard,
} from '../auth/auth.guard.js';

import { AdminCatalogService } from './admin-catalog.service.js';

import {
  CreateCategoryDto,
  CreateProductDto,
  CreateSkuDto,
  SkuQueryDto,
  UpdateCategoryDto,
  UpdateProductDto,
  UpdateSkuDto,
} from './admin-catalog.dto.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminCatalogController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(
    private readonly service: AdminCatalogService,
  ) {}

  // Quản lý nhóm hàng.

  @Delete('categories/:id')
  deleteCategory(@Param('id') id: string) {
    return this.service.deleteCategory(id);
  }

  /**
   * Tiếp nhận yêu cầu: trả toàn bộ nhóm hàng phục vụ biểu mẫu và danh sách quản trị.
   */
  @Get('categories')
  listCategories() {
    return this.service.listCategories();
  }

  /**
   * Tiếp nhận yêu cầu: tạo nhóm hàng và xử lý ràng buộc mã nhóm duy nhất.
   */
  @Post('categories')
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.service.createCategory(dto);
  }

  /**
   * Tiếp nhận yêu cầu: cập nhật nhóm hàng đã tồn tại, giữ các ràng buộc về mã và quan hệ dữ liệu.
   */
  @Patch('categories/:id')
  updateCategory(
    @Param('id') id: string,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.service.updateCategory(id, dto);
  }

  // Quản lý thông tin chung của sản phẩm.

  @Get('products')
  listProducts() {
    return this.service.listProducts();
  }

  /**
   * Tiếp nhận yêu cầu: kiểm tra nhóm hàng rồi tạo thông tin chung của sản phẩm theo dữ liệu hợp lệ.
   */
  @Post('products')
  createProduct(@Body() dto: CreateProductDto) {
    return this.service.createProduct(dto);
  }

  /**
   * Tiếp nhận yêu cầu: cập nhật sản phẩm, kiểm tra nhóm hàng đích và xử lý xung đột dữ liệu.
   */
  @Patch('products/:id')
  updateProduct(
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.service.updateProduct(id, dto);
  }

  /**
   * Tiếp nhận yêu cầu: chuyển sản phẩm sang INACTIVE để ngừng hiển thị mà vẫn giữ liên kết lịch sử
   * đơn hàng.
   */
  @Patch('products/:id/hide')
  hideProduct(@Param('id') id: string) {
    return this.service.hideProduct(id);
  }

  // Quản lý biến thể, giá và tồn kho theo SKU.
  @Get('skus')
  listSkus(@Query() query: SkuQueryDto) {
    return this.service.listSkus(query);
  }
  /**
   * Tiếp nhận yêu cầu: tạo SKU thuộc sản phẩm hợp lệ sau khi đối chiếu giá, tồn và mã biến thể.
   */
  @Post('skus')
  createSku(@Body() dto: CreateSkuDto) {
    return this.service.createSku(dto);
  }

  /**
   * Tiếp nhận yêu cầu: đọc SKU hiện tại, kiểm tra giá/tồn mới rồi cập nhật có điều kiện để tránh
   * ghi đè thay đổi đồng thời.
   */
  @Patch('skus/:id')
  updateSku(
    @Param('id') id: string,
    @Body() dto: UpdateSkuDto,
  ) {
    return this.service.updateSku(id, dto);
  }

  /**
   * Tiếp nhận yêu cầu: chuyển SKU sang INACTIVE bằng kiểm tra đồng thời để giữ dữ liệu giao dịch đã
   * có.
   */
  @Patch('skus/:id/hide')
  hideSku(@Param('id') id: string) {
    return this.service.hideSku(id);
  }
}
