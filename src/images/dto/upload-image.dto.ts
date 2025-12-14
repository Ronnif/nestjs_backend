import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsIn } from 'class-validator';

export class UploadImageDto {
  @ApiProperty({ 
    type: 'string', 
    format: 'binary',
    description: 'Archivo de imagen (máx. 8MB)'
  })
  file: any;

  // ✅ AGREGAR/ACTUALIZAR esta sección:
  @ApiPropertyOptional({ 
    example: 'profiles',
    description: 'Carpeta para organizar imágenes',
    enum: ['reports', 'profiles', 'actions', 'tips', 'events', 'campaigns', 'verification']
  })
  @IsOptional()
  @IsIn(['reports', 'profiles', 'actions', 'tips', 'events', 'campaigns', 'verification'])
  folder?: string;
}