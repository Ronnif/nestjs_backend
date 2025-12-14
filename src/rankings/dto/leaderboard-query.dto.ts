import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsEnum, IsString, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { RankingType, TimePeriod, RankingScope } from '../enums/ranking.enums';

export class LeaderboardQueryDto {
  @ApiProperty({ 
    description: 'Tipo de ranking',
    enum: RankingType,
    default: RankingType.TOTAL_POINTS
  })
  @IsOptional()
  @IsEnum(RankingType)
  type?: RankingType = RankingType.TOTAL_POINTS;

  @ApiProperty({ 
    description: 'Período de tiempo',
    enum: TimePeriod,
    default: TimePeriod.ALL_TIME
  })
  @IsOptional()
  @IsEnum(TimePeriod)
  period?: TimePeriod = TimePeriod.ALL_TIME;

  @ApiProperty({ 
    description: 'Alcance del ranking',
    enum: RankingScope,
    default: RankingScope.GLOBAL
  })
  @IsOptional()
  @IsEnum(RankingScope)
  scope?: RankingScope = RankingScope.GLOBAL;

  @ApiProperty({ 
    description: 'Distrito específico (si scope es by_district)',
    required: false
  })
  @IsOptional()
  @IsString()
  district?: string;

  @ApiProperty({ 
    description: 'Límite de usuarios a devolver',
    minimum: 1,
    maximum: 100,
    default: 20
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiProperty({ 
    description: 'Página (para paginación)',
    minimum: 1,
    default: 1
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  page?: number = 1;

  @ApiProperty({ 
    description: 'Incluir usuarios cercanos geográficamente',
    required: false
  })
  @IsOptional()
  @Type(() => Number)
  latitude?: number;

  @ApiProperty({ 
    description: 'Longitud para búsqueda de usuarios cercanos',
    required: false
  })
  @IsOptional()
  @Type(() => Number)
  longitude?: number;

  @ApiProperty({ 
    description: 'Radio en metros para usuarios cercanos',
    minimum: 100,
    maximum: 50000,
    default: 5000
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(100)
  @Max(50000)
  radius?: number = 5000;
}