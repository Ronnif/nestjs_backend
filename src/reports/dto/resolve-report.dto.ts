import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, ArrayMaxSize, IsString, IsOptional, IsNumber } from 'class-validator';

export class ResolveReportDto {
  @ApiProperty({ description: 'URLs de imágenes', type: [String] })
  @IsArray()
  @IsString({ each: true })
  resolutionImages: string[];

  @ApiProperty({ description: 'Notas de resolución', example: 'Se retiró la basura y se limpió el área.' })
  @IsOptional()
  @IsString()
  resolutionNotes?: string;

  @ApiProperty({ description: 'Ubicación de la resolución', example: 'Calle 123, Barrio 456' })
  @IsOptional()
  @IsString()
  resolutionLocation?: string;

  @ApiPropertyOptional({ description: 'Latitud de la resolución', example: -12.0464 })
  @IsOptional()
  @IsNumber()
  resolutionLatitude?: number;

  @ApiPropertyOptional({ description: 'Longitud de la resolución', example: -77.0428 })
  @IsOptional()
  @IsNumber()
  resolutionLongitude?: number;

  @ApiProperty({ description: 'URLs de videos de resolución', type: [String], required: false })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(1)
  @IsString({ each: true })
  resolutionVideos?: string[];
}