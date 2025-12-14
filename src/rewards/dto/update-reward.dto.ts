import { IsOptional, IsString, IsNumber } from 'class-validator';

export class UpdateRewardDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsNumber()
  pointsRequired?: number;

  @IsOptional()
  @IsString()
  imageUrl?: number;
}