import { IsNotEmpty, IsString, IsNumber, IsOptional } from 'class-validator';

export class CreatePointTransactionDto {
  @IsNotEmpty()
  @IsString()
  type: string;

  @IsNotEmpty()
  @IsNumber()
  points: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNotEmpty()
  userId: number;
}