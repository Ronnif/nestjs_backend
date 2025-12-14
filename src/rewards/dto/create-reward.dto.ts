import { IsNotEmpty, IsString, IsNumber, IsOptional } from 'class-validator';

export class CreateRewardDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsString()
  description: string;

  @IsNotEmpty()
  @IsNumber()
  pointsCost: number;
  @IsOptional()
  @IsString()
  imageUrl?: string;
}