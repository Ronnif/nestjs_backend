import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsArray, IsString, IsNumber, Min, Max, IsEnum } from 'class-validator';
import { Type, Transform } from 'class-transformer';

export class MapFiltersDto {
  @ApiProperty({ 
    description: 'Límites del mapa visible: "lat1,lng1,lat2,lng2"',
    example: '-12.1,-77.1,-12.0,-77.0',
    required: true
  })
  @IsString()
  bounds: string;

  @ApiProperty({ 
    description: 'Tipos de incidentes a mostrar',
    type: [String],
    enum: ['basura', 'areas_verdes', 'parques_sucios', 'desague', 'agua_potable', 'animales', 'desmonte', 'plagas', 'autos_abandonados'],
    required: false
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => Array.isArray(value) ? value : [value])
  incidentTypes?: string[];

  @ApiProperty({ 
    description: 'Estados de reportes a mostrar',
    type: [String],
    enum: ['pendiente', 'en_proceso', 'resuelto', 'rechazado'],
    required: false
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => Array.isArray(value) ? value : [value])
  statuses?: string[];

  @ApiProperty({ 
    description: 'Prioridades a mostrar',
    type: [String],
    enum: ['baja', 'media', 'alta', 'critica'],
    required: false
  })
  @IsOptional()
  @IsArray()
  @Transform(({ value }) => Array.isArray(value) ? value : [value])
  priorities?: string[];

  @ApiProperty({ 
    description: 'Filtrar por distrito específico',
    required: false
  })
  @IsOptional()
  @IsString()
  district?: string;

  @ApiProperty({ 
    description: 'Días hacia atrás (reportes recientes)',
    minimum: 1,
    maximum: 365,
    default: 30,
    required: false
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(365)
  daysBack?: number = 30;

  @ApiProperty({ 
    description: 'Límite de marcadores a devolver',
    minimum: 1,
    maximum: 5000,
    default: 1000,
    required: false
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(5000)
  limit?: number = 1000;

  @ApiProperty({ 
    description: 'Nivel de zoom del mapa (afecta clustering)',
    minimum: 1,
    maximum: 20,
    required: false
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(20)
  zoom?: number;
}