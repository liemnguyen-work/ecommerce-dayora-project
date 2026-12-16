/**
 * Kiểm tra dữ liệu tạo/cập nhật nhóm hàng, sản phẩm và SKU trước khi vào service.
 */

import { Type } from 'class-transformer';
import { Scenario } from '../generated/prisma/enums.js';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
  Validate,
  ValidateIf,
  ValidatorConstraint,
} from 'class-validator';

import type {
  ValidationArguments,
  ValidatorConstraintInterface,
} from 'class-validator';

const MAX_INT = 2147483647;
const SKU_CODE_PATTERN = /^DAY-[A-Z]{2}-[0-9]{3}$/;
const STATUSES = ['ACTIVE', 'INACTIVE'] as const;

// Kiểm tra giá khuyến mãi khi đã có cả price và salePrice.
@ValidatorConstraint({ name: 'salePriceBelowPrice', async: false })
export class SalePriceBelowPrice
  implements ValidatorConstraintInterface
{
  /**
   * Kiểm tra giá giảm khi DTO có đủ giá gốc. Service tiếp tục đối chiếu dữ liệu hiện tại với yêu
   * cầu PATCH thiếu giá gốc.
   */
  validate(value: unknown, args: ValidationArguments): boolean {
    if (value === undefined || value === null) {
      return true;
    }

    if (typeof value !== 'number' || !Number.isInteger(value)) {
      return false;
    }

    const data = args.object as { price?: unknown };

    // Với PATCH chỉ gửi salePrice, dịch vụ phải lấy price hiện tại
    // từ cơ sở dữ liệu để kiểm tra.
    if (data.price === undefined) {
      return true;
    }

    return (
      typeof data.price === 'number' &&
      Number.isInteger(data.price) &&
      value < data.price
    );
  }

  /**
   * Trả thông báo xác thực dùng cho ràng buộc giá giảm thấp hơn giá gốc.
   */
  defaultMessage(): string {
    return 'salePrice phải nhỏ hơn price';
  }
}

// =====================================================
// 1. Dữ liệu tạo nhóm hàng.
// =====================================================

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  code!: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  name!: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  sortOrder?: number;
}

// =====================================================
// 2. Dữ liệu cập nhật nhóm hàng.
// =====================================================

export class UpdateCategoryDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  code?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  name?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  sortOrder?: number;
}
export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  categoryId!: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'Slug chỉ gồm chữ thường, số và dấu gạch nối' })
  slug!: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  name!: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  guide?: string | null;

  @IsOptional()
  @IsString()
  material?: string | null;

@ValidateIf((_, value) => value !== undefined)
@IsArray()
@IsEnum(Scenario, { each: true })
scenarios?: Scenario[];

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isFeatured?: boolean;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(STATUSES)
  status?: 'ACTIVE' | 'INACTIVE';
}

// =====================================================
// 4. Dữ liệu cập nhật sản phẩm.
// =====================================================

export class UpdateProductDto {
  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  categoryId?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, { message: 'Slug chỉ gồm chữ thường, số và dấu gạch nối' })
  slug?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  name?: string;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  guide?: string | null;

  @IsOptional()
  @IsString()
  material?: string | null;

@ValidateIf((_, value) => value !== undefined)
@IsArray()
@IsEnum(Scenario, { each: true })
scenarios?: Scenario[];

  @ValidateIf((_, value) => value !== undefined)
  @IsBoolean()
  isFeatured?: boolean;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(STATUSES)
  status?: 'ACTIVE' | 'INACTIVE';
}

// =====================================================
// 5. Dữ liệu tạo biến thể SKU.
// =====================================================

export class SkuQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000000)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  productId?: string;
}
export class CreateSkuDto {
  @IsString()
  @Matches(SKU_CODE_PATTERN)
  code!: string;

  @IsString()
  @IsNotEmpty()
  productId!: string;

  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  price!: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  @Validate(SalePriceBelowPrice)
  salePrice?: number | null;

@IsString()
@IsNotEmpty()
color!: string;

@IsString()
@IsNotEmpty()
unit!: string;

@IsString()
@IsNotEmpty()
useType!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  stock?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  unitQty?: number | null;

@IsOptional()
@IsNumber({ maxDecimalPlaces: 1 })
@Min(0)
@Max(99999.9)
lengthCm?: number | null;

@IsOptional()
@IsNumber({ maxDecimalPlaces: 1 })
@Min(0)
@Max(99999.9)
widthCm?: number | null;

@IsOptional()
@IsNumber({ maxDecimalPlaces: 1 })
@Min(0)
@Max(99999.9)
heightCm?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  volumeMl?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  capacityPeople?: number | null;

  @IsOptional()
  @IsString()
  imageUrl?: string | null;

  @IsOptional()
  @IsString()
  imageSource?: string | null;

  @IsOptional()
  @IsIn(STATUSES)
  status?: 'ACTIVE' | 'INACTIVE';
}

// =====================================================
// 6. Dữ liệu cập nhật biến thể SKU.
// =====================================================

export class UpdateSkuDto {
  // KHÔNG khai báo code.
  // KHÔNG khai báo productId.
  // KHÔNG cho phía gọi API cập nhật trường reserved.

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  price?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  @Validate(SalePriceBelowPrice)
  salePrice?: number | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  color?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  unit?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  useType?: string;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  stock?: number;

  @ValidateIf((_, value) => value !== undefined)
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  unitQty?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(99999.9)
  lengthCm?: number | null;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(99999.9)
  widthCm?: number | null;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 1 })
  @Min(0)
  @Max(99999.9)
  heightCm?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  volumeMl?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(MAX_INT)
  capacityPeople?: number | null;

  @IsOptional()
  @IsString()
  imageUrl?: string | null;

  @IsOptional()
  @IsString()
  imageSource?: string | null;

  @ValidateIf((_, value) => value !== undefined)
  @IsIn(STATUSES)
  status?: 'ACTIVE' | 'INACTIVE';
}
