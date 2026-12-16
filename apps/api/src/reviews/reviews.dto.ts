/**
 * Khai báo cấu trúc dữ liệu đầu vào và các điều kiện kiểm tra cho đánh giá sản phẩm.
 */

import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, Matches } from 'class-validator';

export class CreateReviewDto {
  @IsString() @IsNotEmpty() orderId!: string;
  @IsString() @IsNotEmpty() productId!: string;
  @IsInt() @Min(1) @Max(5) rating!: number;
  @IsOptional() @IsString() @Matches(/\S/) @Matches(/^(?![\s\S]*<\s*script(?=[\s/>]))[\s\S]*$/i) @MaxLength(1000) comment?: string;
}
