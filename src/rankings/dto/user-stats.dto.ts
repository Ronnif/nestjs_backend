import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsNumber, IsString } from 'class-validator';
import { TimePeriod } from '../enums/ranking.enums';

export class UserStatsQueryDto {
  @ApiProperty({ 
    description: 'Período para las estadísticas',
    enum: TimePeriod,
    default: TimePeriod.ALL_TIME
  })
  @IsOptional()
  @IsEnum(TimePeriod)
  period?: TimePeriod = TimePeriod.ALL_TIME;

  @ApiProperty({ 
    description: 'Incluir comparación con otros usuarios',
    type: Boolean,
    default: true
  })
  @IsOptional()
  includeComparison?: boolean = true;

  @ApiProperty({ 
    description: 'Incluir progreso de logros',
    type: Boolean,
    default: true
  })
  @IsOptional()
  includeAchievements?: boolean = true;
}

interface ActivityMetadata {
  location?: string;
  priority?: 'baja' | 'media' | 'alta' | 'critica';
  category?: string;
  points?: number;
  timestamp?: Date;
  relatedUsers?: number[];
  [key: string]: any;
}

export class UpdateUserStatsDto {
  @ApiProperty({ 
    description: 'Puntos a agregar',
    type: Number,
    example: 50
  })
  @IsOptional()
  @IsNumber()
  pointsToAdd?: number;

  @ApiProperty({ 
    description: 'Tipo de actividad realizada',
    type: String,
    example: 'create_report',
    enum: ['create_report', 'resolve_report', 'complete_action', 'help_neighbor']
  })
  @IsOptional()
  @IsString()
  activityType?: string;

  @ApiProperty({ 
    description: 'ID de la entidad relacionada (reporte, acción, etc.)',
    type: Number,
    example: 123
  })
  @IsOptional()
  @IsNumber()
  relatedEntityId?: number;

  @ApiProperty({ 
    description: 'Metadatos adicionales de la actividad',
    type: 'object',
    additionalProperties: true,
    properties: {
      location: { type: 'string', description: 'Ubicación' },
      priority: { type: 'string', description: 'Prioridad' },
      category: { type: 'string', description: 'Categoría' },
      points: { type: 'number', description: 'Puntos calculados' }
    },
    example: { 
      location: 'San Isidro',
      priority: 'alta',
      category: 'basura',
      timestamp: '2025-10-12T10:30:00Z'
    }
  })
  @IsOptional()
  metadata?: ActivityMetadata;
}