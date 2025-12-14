import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min, IsOptional, IsEnum, IsString } from 'class-validator';

export class ListReportsQuery {
  @ApiPropertyOptional({ description: 'Página (desde 1)', minimum: 1, default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page: number = 1;

  @ApiPropertyOptional({ default: 10 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  limit?: number = 10;

  @ApiPropertyOptional({ enum: ['createdAt','priority','status'] })
  @IsOptional()
  @IsString()
  sortBy?: 'createdAt' | 'priority' | 'status';

  @ApiPropertyOptional({ enum: ['asc','desc'], default: 'desc' })
  @IsOptional()
  @IsString()
  sortOrder?: 'asc' | 'desc' = 'desc';

  @ApiPropertyOptional({ enum: ['pendiente','en_proceso','resuelto','rechazado'] })
  @IsOptional()
  @IsEnum(['pendiente','en_proceso','resuelto','rechazado'])
  status?: string;

  @ApiPropertyOptional({ enum: ['baja','media','alta','critica'] })
  @IsOptional()
  @IsEnum(['baja','media','alta','critica'])
  priority?: string;

  @ApiPropertyOptional({ enum: ['basura','areas_verdes','parques_sucios','desague','agua_potable','animales','desmonte','plagas','autos_abandonados'] })
  @IsOptional()
  @IsEnum(['basura','areas_verdes','parques_sucios','desague','agua_potable','animales','desmonte','plagas','autos_abandonados'])
  type?: string;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  userId?: number;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  subdivisionId?: number;

  @ApiPropertyOptional()
  @Type(() => Number)
  @IsInt()
  @IsOptional()
  districtId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dateFrom?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dateTo?: string;

  // Bounds geoespaciales opcionales
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() minLat?: number;
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() maxLat?: number;
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() minLng?: number;
  @ApiPropertyOptional() @Type(() => Number) @IsOptional() maxLng?: number;
}