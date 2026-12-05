import {
  Allow,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateRuleSetDto {
  @IsOptional()
  @IsInt()
  @Min(1)
  fromVersion?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}

export class UpdateRuleSetDto {
  @Allow()
  rules!: unknown;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string;
}
