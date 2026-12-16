/**
 * Khai báo cấu trúc dữ liệu đầu vào và các điều kiện kiểm tra cho giỏ hàng.
 */

import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { BuildKitDto } from '../kit/kit.dto.js';

export class QuantityDto {
  @IsInt()
  @Min(1)
  @Max(99)
  quantity!: number;
}

export class AddItemDto extends QuantityDto {
  @IsString()
  skuId!: string;

  @IsOptional()
  @IsBoolean()
  onlyIfProductAbsent?: boolean;
}

export class BulkDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => AddItemDto)
  items!: AddItemDto[];

  @IsOptional()
  @IsString()
  kitId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  ruleSetVersion?: number;

  @IsOptional()
  @ValidateNested()
  @Type(() => BuildKitDto)
  kitSnapshot?: BuildKitDto;
}
