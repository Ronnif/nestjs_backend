import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum } from 'class-validator';

export class HeatmapQueryDto {
  @ApiProperty({ 
    description: 'Límites del mapa para heatmap: "lat1,lng1,lat2,lng2"',
    example: '-12.1,-77.1,-12.0,-77.0',
    required: true
  })
  @IsString()
  bounds: string;

  @ApiProperty({ 
    description: 'Tipo de incidente específico para heatmap',
    enum: ['basura', 'areas_verdes', 'parques_sucios', 'desague', 'agua_potable', 'animales', 'desmonte', 'plagas', 'autos_abandonados'],
    required: false
  })
  @IsOptional()
  @IsEnum(['basura', 'areas_verdes', 'parques_sucios', 'desague', 'agua_potable', 'animales', 'desmonte', 'plagas', 'autos_abandonados'])
  incidentType?: string;

  @ApiProperty({ 
    description: 'Período de tiempo para análisis',
    enum: ['week', 'month', 'quarter', 'year'],
    default: 'month',
    required: false
  })
  @IsOptional()
  @IsEnum(['week', 'month', 'quarter', 'year'])
  period?: 'week' | 'month' | 'quarter' | 'year' = 'month';
}