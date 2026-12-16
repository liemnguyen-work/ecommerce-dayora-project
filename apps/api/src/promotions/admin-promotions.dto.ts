/**
 * Khai báo cấu trúc dữ liệu đầu vào và các điều kiện kiểm tra cho chương trình ưu đãi.
 */

import { IsBoolean, IsDateString, IsInt, IsOptional, IsString, Length, Matches, MaxLength, Min } from 'class-validator';

export class PromotionDto {
  @IsOptional() @IsString() @MaxLength(6000) description?: string | null;
  @IsOptional() @IsString() @MaxLength(4000) terms?: string | null;
  @IsOptional() @IsString() @Length(1, 100) voucherId?: string | null;
  @IsOptional() @IsString() @Length(1, 120) title?: string;
  @IsOptional() @IsString() @MaxLength(2000) subtitle?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) imageUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) @Matches(/^\/(?!\/)[^\\\s\p{Cc}]*$/u) link?: string | null;
  @IsOptional() @IsString() @MaxLength(2000) @Matches(/^\/(?!\/)[^\\\s\p{Cc}]*$/u) linkUrl?: string | null;
  @IsOptional() @IsDateString() startsAt?: string | null;
  @IsOptional() @IsDateString() endsAt?: string | null;
  @IsOptional() @IsBoolean() isActive?: boolean;
  @IsOptional() @IsInt() @Min(0) sortOrder?: number;
}

export class PromotionActiveDto {
  @IsBoolean() isActive!: boolean;
}
