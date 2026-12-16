/**
 * Điểm tiếp nhận HTTP, kiểm tra đầu vào/quyền theo khai báo của tuyến và chuyển xử lý sang dịch
 * vụ nghiệp vụ.
 */

import { Body, Controller, DefaultValuePipe, Delete, Get, Inject, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, Roles, RolesGuard } from '../auth/auth.guard.js';
import { CreateReviewDto } from './reviews.dto.js';
import { ReviewsService } from './reviews.service.js';

type AuthRequest = { user: { id: string } };

@Controller()
export class ReviewsController {
  /**
   * Nhận các phụ thuộc được NestJS cung cấp để dịch vụ hoặc controller sử dụng.
   */
  constructor(@Inject(ReviewsService) private readonly reviews: ReviewsService) {}

  /**
   * Tiếp nhận yêu cầu: phân trang đánh giá, tính trung bình sao và rút gọn tên người đánh giá khi
   * trả dữ liệu công khai.
   */
  @Get('products/:slug/reviews')
  list(@Param('slug') slug: string, @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number) {
    return this.reviews.list(slug, page);
  }

  /**
   * Tiếp nhận yêu cầu: tìm các cặp đơn–sản phẩm đã đủ điều kiện và chưa được người dùng đánh giá.
   */
  @Get('reviews/reviewable')
  @UseGuards(JwtAuthGuard)
  reviewable(@Req() req: AuthRequest) { return this.reviews.reviewable(req.user.id); }

  /**
   * Tiếp nhận yêu cầu: chỉ cho đánh giá sản phẩm thuộc đơn của khách đã thanh toán và đã giao, dùng
   * ràng buộc duy nhất để ngăn đánh giá trùng.
   */
  @Post('reviews')
  @UseGuards(JwtAuthGuard)
  create(@Req() req: AuthRequest, @Body() dto: CreateReviewDto) { return this.reviews.create(req.user.id, dto); }

  /**
   * Tiếp nhận yêu cầu: lấy danh sách đánh giá phục vụ quản trị theo thứ tự mới nhất.
   */
  @Get('admin/reviews')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  adminList() { return this.reviews.adminList(); }

  /**
   * Tiếp nhận yêu cầu: xóa đánh giá được quản trị chỉ định và báo không tìm thấy nếu bản ghi không
   * tồn tại.
   */
  @Delete('admin/reviews/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  deleteReview(@Param('id') id: string) { return this.reviews.deleteReview(id); }
}
