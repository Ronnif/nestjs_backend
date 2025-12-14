import type { Express } from 'express';
import {
  Controller, Post, Delete, Body, UseGuards, UseInterceptors, UploadedFile, UploadedFiles,
  BadRequestException // <-- agrega aquí Get y Param
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiBody, ApiResponse } from '@nestjs/swagger';
import { ImagesService } from './images.service';
import { UploadImageDto, UploadMultipleImagesDto, DeleteImageDto } from './dto';

@ApiTags('images')
@Controller('images')
@UseGuards(AuthGuard('jwt'))
export class ImagesController {
  constructor(private readonly imagesService: ImagesService) {}

  // Endpoint original (mantener para compatibilidad)
  @Post('upload')
  @ApiOperation({ summary: 'Subir imagen individual a Azure Blob Storage' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadImageDto })
  @ApiResponse({ status: 201, description: 'Imagen subida correctamente' })
  @UseInterceptors(FileInterceptor('file'))
  async uploadImage(
    @UploadedFile() file: Express.Multer.File,
    @Body('folder') folder?: string,
  ) {
    if (!file) throw new BadRequestException('No file uploaded');
    
    return this.imagesService.uploadSingleImage(file, folder);
  }

  @Post('upload-multiple')
  @ApiOperation({ summary: 'Subir múltiples imágenes (máx. 3) para reportes' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadMultipleImagesDto })
  @ApiResponse({ status: 201, description: 'Imágenes subidas correctamente' })
  @UseInterceptors(FilesInterceptor('files', 3, {
    fileFilter: (req, file, cb) => {
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Solo se permiten archivos de imagen'), false);
      }
    },
    limits: {
      fileSize: 8 * 1024 * 1024, // 8MB por imagen (antes de compresión)
      files: 3
    }
  }))
  async uploadMultipleImages(
    @UploadedFiles() files: Express.Multer.File[],
    @Body('folder') folder?: string,
    @Body('reportId') reportId?: string,
    @Body('quality') quality?: 'low' | 'medium' | 'high',
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Debe subir al menos una imagen');
    }

    if (files.length > 3) {
      throw new BadRequestException('Máximo 3 imágenes por reporte');
    }


    const options: any = {};
    
    if (folder) {
      options.folder = folder;  // Solo si se envía folder manualmente
    }
    // Si NO se envía folder, el service usará getSmartFolder(reportId)
    
    if (reportId) {
      options.reportId = reportId;
    }
    
    if (quality) {
      options.quality = quality;
    } else {
      options.quality = 'medium';  // Default quality
    }

    return this.imagesService.uploadMultipleImages(files, options);
  }

  @Delete()
  @ApiOperation({ summary: 'Eliminar imagen de Azure Blob Storage' })
  @ApiBody({ type: DeleteImageDto })
  @ApiResponse({ status: 200, description: 'Imagen eliminada correctamente' })
  async deleteImage(@Body() body: DeleteImageDto) {
    return this.imagesService.deleteImage(body.blobName);
  }

  // ✨ NUEVO: Eliminar múltiples imágenes
  @Delete('multiple')
  @ApiOperation({ summary: 'Eliminar múltiples imágenes' })
  @ApiBody({ 
    schema: {
      type: 'object',
      properties: {
        blobNames: {
          type: 'array',
          items: { type: 'string' },
          example: ['image1.jpg', 'image2.jpg']
        }
      }
    }
  })
  async deleteMultipleImages(@Body('blobNames') blobNames: string[]) {
    if (!blobNames || blobNames.length === 0) {
      throw new BadRequestException('Debe proporcionar al menos un nombre de imagen');
    }

    return this.imagesService.deleteMultipleImages(blobNames);
  }
}