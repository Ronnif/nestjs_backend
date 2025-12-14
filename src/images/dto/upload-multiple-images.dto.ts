import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsIn } from 'class-validator';

export class UploadMultipleImagesDto {
  @ApiProperty({ 
    type: 'array',
    items: { type: 'string', format: 'binary' },
    description: 'Hasta 3 imágenes (máx. 8MB c/u)'
  })
  files: any[];

  // ✅ REEMPLAZAR esta sección:
  @ApiPropertyOptional({ 
    example: 'reports',
    description: 'Carpeta para organizar imágenes',
    enum: ['reports', 'profiles', 'actions', 'tips', 'events', 'campaigns', 'verification']
  })
  @IsOptional()
  @IsIn(['reports', 'profiles', 'actions', 'tips', 'events', 'campaigns', 'verification'])
  folder?: string;

  @ApiPropertyOptional({ 
    example: 'report-123', 
    description: 'ID del reporte asociado' 
  })
  @IsOptional()
  @IsString()
  reportId?: string;

  @ApiPropertyOptional({ 
    example: 'medium',
    description: 'Calidad de compresión',
    enum: ['low', 'medium', 'high']
  })
  @IsOptional()
  @IsIn(['low', 'medium', 'high'])
  quality?: 'low' | 'medium' | 'high';
}