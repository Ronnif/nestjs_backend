import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {IsNotEmpty,IsString, IsOptional,IsEnum, IsNumber,IsArray,IsInt,ArrayMinSize,ArrayMaxSize}from 'class-validator';
import { Type } from 'class-transformer';

export enum ReportType {
  monticulo_de_residuos = 'monticulo_de_residuos',
  areas_verdes_descuidadas = 'areas_verdes_descuidadas',
  parques_sucios = 'parques_sucios',
  desborde_de_desague = 'desborde_de_desague',
  fuga_de_agua_potable = 'fuga_de_agua_potable',
  animales_en_estado_critico = 'animales_en_estado_critico',
  desmonte = 'desmonte',
  presencia_de_plagas = 'presencia_de_plagas',
  autos_abandonados = 'autos_abandonados',
}

export enum ReportPriority {
  baja = 'baja',
  media = 'media',
  alta = 'alta',
  critica = 'critica',
}

export class CreateReportDto {
  @ApiProperty({ description: 'Título del reporte' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ description: 'Descripción del reporte' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ enum: ReportType })
  @IsEnum(ReportType)
  type!: ReportType;

  @ApiPropertyOptional({ enum: ReportPriority })
  @IsOptional()
  @IsEnum(ReportPriority)
  priority?: ReportPriority;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  location?: string;

  @ApiProperty({ description: 'Latitud' })
  @Type(() => Number)
  @IsNumber()
  latitude!: number;

  @ApiProperty({ description: 'Longitud' })
  @Type(() => Number)
  @IsNumber()
  longitude!: number;

  @ApiPropertyOptional({ type: [String], maxItems: 3, description: 'URLs de imágenes (máximo 3)' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(3)
  @IsString({ each: true })
  imageUrls?: string[];

  @ApiPropertyOptional({ type: [String], maxItems: 1, description: 'URLs de video (máximo 1)' })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1)
  @IsString({ each: true })
  videoUrls?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsInt()
  @Type(() => Number)
  userId?: number;
}