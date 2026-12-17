/**
 * Khai báo cấu trúc dữ liệu đầu vào và các điều kiện kiểm tra cho đặt hàng.
 */

import { Type } from 'class-transformer';
import {
  IsArray,
  ArrayMinSize,
  ArrayMaxSize,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Length,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class AddressDto {
  @IsString()
  province!: string;

  @IsOptional()
  @IsString()
  district?: string;

}

export class ExpectedDto {
  @IsString()
  skuId!: string;

  @IsInt()
  @Min(0)
  unitPrice!: number;
}

export class RecipientDto extends AddressDto {
  @IsString()
  @Length(1, 100)
  name!: string;

  @IsString()
  @Matches(/^(0|\+84)\d{9}$/)
  phone!: string;

  @IsString()
  @Length(1, 300)
  address!: string;
}

export class CreateOrderDto {
  @IsObject()
  @ValidateNested()
  @Type(() => RecipientDto)
  recipient!: RecipientDto;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => ExpectedDto)
  expected!: ExpectedDto[];

  @IsInt()
  @Min(0)
  expectedTotal!: number;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  voucherCode?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  pointsToUse?: number;
}

export class PreviewDto {
  @IsOptional()
  @IsString()
  voucherCode?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  pointsToUse?: number;

  @IsOptional()
@IsObject()
@ValidateNested()
@Type(() => AddressDto)
address?: AddressDto;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ExpectedDto)
  expected?: ExpectedDto[];
}
