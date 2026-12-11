import { IsInt, IsNotEmpty, IsOptional, IsString, Max, MaxLength, Min, Matches } from 'class-validator';

export class CreateReviewDto {
  @IsString() @IsNotEmpty() orderId!: string;
  @IsString() @IsNotEmpty() productId!: string;
  @IsInt() @Min(1) @Max(5) rating!: number;
  @IsOptional() @IsString() @Matches(/\S/) @MaxLength(1000) comment?: string;
}
