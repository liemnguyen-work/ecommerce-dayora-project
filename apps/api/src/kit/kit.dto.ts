
import { Type } from 'class-transformer';
import {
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

export class KitAiDto {
  @ValidateBy({
    name: 'tripDescription',
    validator: {
      validate: (value: unknown) => typeof value === 'string' && hasLength(value, 3, 300) && /\S/u.test(value),
    },
  }, { message: 'Mô tả chuyến đi phải là chuỗi từ 3 đến 300 ký tự và có nội dung.' })
  text!: string;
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
