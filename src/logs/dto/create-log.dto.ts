import { IsNotEmpty, IsString, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export class CreateLogDto {
  @ApiProperty({ example: 'LOGIN' })
  @IsNotEmpty()
  @IsString()
  action: string;

  @ApiPropertyOptional({ example: 'Usuario inició sesión' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  userId?: number;
}