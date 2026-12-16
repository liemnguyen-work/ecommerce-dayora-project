/**
 * Khai báo cấu trúc dữ liệu đầu vào và các điều kiện kiểm tra cho quản trị voucher.
 */

import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';

const MAX_INT = 2147483647;

export class ActiveDto {
  @IsBoolean()
  isActive!: boolean;
}

export class VoucherQueryDto {
  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @IsIn(['disabled', 'expired', 'scheduled', 'active'])
  status?: 'disabled' | 'expired' | 'scheduled' | 'active';

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;
}

export class CreateVoucherDto {
  @IsString() @MinLength(1) code!: string;
  @IsString() @MinLength(1) description!: string;
  @IsDateString() startsAt!: string;
  @IsDateString() endsAt!: string;
  @IsOptional() @IsInt() @Min(1) @Max(100) percentOff?: number | null;
  @IsOptional() @IsInt() @Min(1) amountOff?: number | null;
  @IsOptional() @IsInt() @Min(0) maxDiscount?: number | null;
  @IsOptional() @IsInt() @Min(0) minOrderValue?: number | null;
  @IsOptional() @IsInt() @Min(0) usageLimit?: number | null;
  @IsOptional() @IsInt() @Min(0) perUserLimit?: number | null;
  @IsOptional() @IsBoolean() isActive?: boolean;
}

export class UpdateVoucherDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @MinLength(1)
  @Matches(/\S/)
  description?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsDateString({ strict: true })
  startsAt?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsDateString({ strict: true })
  endsAt?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  usageLimit?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  perUserLimit?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  minOrderValue?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  maxDiscount?: number | null;
}
