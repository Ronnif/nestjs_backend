import { IsOptional, IsString, IsNumber } from 'class-validator';

export class UpdatePointTransactionDto {
  @IsOptional()
  @IsString()
  type?: string;

  @IsOptional()
  @IsNumber()
  points?: number;

  @IsOptional()
  @IsString()
  description?: string;
}