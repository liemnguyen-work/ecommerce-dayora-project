/**
 * Khai báo cấu trúc dữ liệu đầu vào và các điều kiện kiểm tra cho Kit Builder và trợ lý AI.
 */


import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  length as hasLength,
  Min,
  ValidateIf,
  ValidateBy,
  ValidateNested,
} from 'class-validator';

export class OwnedKitItemDto {
  @IsString()
  @IsNotEmpty()
  useType!: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  quantity?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  capacityPeople?: number;
}

export class KitLineAdjustmentDto {
  @IsString()
  @IsNotEmpty()
  ruleId!: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  skuId?: string;

  @IsBoolean()
  selected!: boolean;

  @IsOptional()
  @IsInt()
  @Min(0)
  quantity?: number;
}

export class BuildKitDto {
  @IsIn(['PICNIC', 'DATE', 'BEACH'])
  scenario!: string;

  @IsInt()
  @Min(1)
  @Max(8)
  people!: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  budget?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OwnedKitItemDto)
  owned?: OwnedKitItemDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => KitLineAdjustmentDto)
  lines?: KitLineAdjustmentDto[];
}

export class KitChangeDto {
  @IsString()
  @IsNotEmpty()
  ruleId!: string;

  @ValidateIf((dto: KitChangeDto) =>
    dto.skuId !== undefined || dto.quantity === undefined,
  )
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  skuId?: string;

  @ValidateIf((dto: KitChangeDto) =>
    dto.quantity !== undefined,
  )
  @IsInt()
  @Min(1)
  quantity?: number;
}

export class AdjustKitDto extends BuildKitDto {
  @IsOptional()
  @ValidateNested()
  @Type(() => KitChangeDto)
  change?: KitChangeDto;
}

export class KitAiContextOwnedDto {
  @IsIn(['seating', 'drink_personal', 'tissue', 'food_container', 'drink_cup', 'utensils', 'trash_bag', 'bag'])
  useType!: string;
  @IsOptional() @IsInt() @Min(1) @Max(10000)
  // Khăn giấy được tính theo tờ nên có giới hạn 10.000. Các loại đồ khác nhận tối đa 20 đơn vị.
  @ValidateBy({ name: 'ownedQuantityLimit', validator: { validate: (value: unknown, args) => value == null || (typeof value === 'number' && value <= ((args?.object as { useType?: string })?.useType === 'tissue' ? 10000 : 20)) } })
  quantity?: number;
  @IsOptional() @IsInt() @Min(1) @Max(99)
  // Chỉ nhận sức chứa theo số người cho vật dụng dùng làm chỗ ngồi.
  @ValidateBy({ name: 'matCapacityOnly', validator: { validate: (value: unknown, args) => value == null || (args?.object as { useType?: string })?.useType === 'seating' } })
  capacityPeople?: number;
}

export class KitAiContextDto {
  @ValidateIf((_object, value) => value !== null)
  @IsIn(['PICNIC', 'DATE', 'BEACH'])
  scenario!: 'PICNIC' | 'DATE' | 'BEACH' | null;
  @ValidateIf((_object, value) => value !== null)
  @IsInt() @Min(1) @Max(8)
  people!: number | null;
  @ValidateIf((_object, value) => value !== null)
  @IsInt() @Min(1) @Max(Number.MAX_SAFE_INTEGER)
  budget!: number | null;
  @IsArray() @ArrayMaxSize(8) @ValidateNested({ each: true }) @Type(() => KitAiContextOwnedDto)
  owned!: KitAiContextOwnedDto[];
}

export class KitAiDto {
  @ValidateBy({
    name: 'tripDescription',
    validator: {
      // Mô tả từ 3 đến 300 ký tự phải chứa ít nhất một ký tự khác khoảng trắng.
      validate: (value: unknown) => typeof value === 'string' && hasLength(value, 3, 300) && /\S/u.test(value),
    },
  }, { message: 'Mô tả chuyến đi phải là chuỗi từ 3 đến 300 ký tự và có nội dung.' })
  text!: string;

  @IsOptional() @ValidateNested() @Type(() => KitAiContextDto)
  context?: KitAiContextDto;
}

export class KitAiChatOwnedDto extends OwnedKitItemDto {
  @IsOptional()
  @IsBoolean()
  selfProvided?: boolean;
}

export class KitAiChatNeedsDto {
  @IsIn(['PICNIC', 'DATE', 'BEACH'])
  scenario!: string;
  @IsInt() @Min(1) @Max(8)
  people!: number;
  @IsOptional() @IsInt() @Min(1)
  budget?: number;
  @IsArray() @ValidateNested({ each: true }) @Type(() => KitAiChatOwnedDto)
  owned!: KitAiChatOwnedDto[];
  @IsOptional() @IsString() @MaxLength(200)
  note?: string;
}

export class KitAiChatLineDto extends KitLineAdjustmentDto {
  @IsString() @IsNotEmpty() @MaxLength(100)
  useType!: string;
}

export class KitAiChatDto extends KitAiDto {
  @ValidateNested() @Type(() => KitAiChatNeedsDto) @IsNotEmpty()
  needs!: KitAiChatNeedsDto;
  @IsArray() @ValidateNested({ each: true }) @Type(() => KitAiChatLineDto)
  lines!: KitAiChatLineDto[];
}
