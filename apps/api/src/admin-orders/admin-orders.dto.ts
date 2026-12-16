/**
 * Khai báo cấu trúc dữ liệu đầu vào và các điều kiện kiểm tra cho quản trị đơn hàng.
 */

import { Type } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
} from 'class-validator';

import {
  OrderStatus,
  PaymentStatus,
  ShippingStatus,
} from '../generated/prisma/enums.js';


export class OrdersQueryDto {
  @IsOptional()
  @IsString()
  @IsDateString({ strict: true })
  @Matches(
    /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/,
  )
  from?: string;

  @IsOptional()
  @IsString()
  @IsDateString({ strict: true })
  @Matches(
    /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2}))?$/,
  )
  to?: string;
  @IsOptional()
  @IsEnum(OrderStatus)
  status?: OrderStatus;

  @IsOptional()
  @IsEnum(PaymentStatus)
  paymentStatus?: PaymentStatus;

  @IsOptional()
  @IsEnum(ShippingStatus)
  shippingStatus?: ShippingStatus;

  @IsOptional()
  @IsString()
  q?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;
}

export class UpdateStatusDto {
  @IsIn(['status', 'shippingStatus'])
  field!: 'status' | 'shippingStatus';

  @IsString()
  @IsNotEmpty()
  to!: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
