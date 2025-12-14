import { Injectable, BadRequestException } from '@nestjs/common';
import { AzureBlobProvider } from './azure/azure-blob.provider';
import { ImageCompressionService } from './services/image-compression.service';
import { PrismaService } from '../prisma/prisma.service';

export interface UploadOptions {
  folder?: string;
  reportId?: string;
  quality?: 'low' | 'medium' | 'high';
}

export interface MultipleUploadResult {
  message: string;
  images: any[];
  totalImages: number;
  totalOriginalSize: number;
  totalCompressedSize: number;
  totalSaved: number;
  compressionStats: {
    averageCompression: number;
    totalCompressionRatio: number;
  };
}

export enum ImageFolder {
  REPORTS = 'reports',
  PROFILES = 'profiles', 
  ACTIONS = 'actions',
  TIPS = 'tips',
  EVENTS = 'events',
  CAMPAIGNS = 'campaigns',
  VERIFICATION = 'verification'
}

@Injectable()
export class ImagesService {
  constructor(
    private readonly azureBlobProvider: AzureBlobProvider,
    private readonly imageCompressionService: ImageCompressionService,
    private readonly prisma: PrismaService, // <-- Agrega PrismaService
  ) {}

  // Método original (mantener compatibilidad)
  async uploadSingleImage(file: Express.Multer.File, folder: string = '') {
  // Validaciones
  if (!file.mimetype.startsWith('image/')) {
    throw new BadRequestException('Solo se permiten archivos de imagen');
  }
  
  if (file.size > 20 * 1024 * 1024) {
    throw new BadRequestException('El archivo excede el tamaño máximo de 20MB');
  }

  // Comprimir si es necesario
  let processedFile = file;
  if (file.size > 8 * 1024 * 1024) {
    const compressed = await this.imageCompressionService.compressImage(file.buffer);
    processedFile = {
      ...file,
      buffer: compressed.buffer,
      size: compressed.compressedSize
    };
  }

  // Generar nombre único de archivo
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2, 8);
  const extension = file.originalname.split('.').pop();
  const fileName = `${timestamp}-${randomId}.${extension}`;
  
  // Solo usar folder si se proporciona y no está vacío
  const blobPath = folder ? `${folder}/${fileName}` : fileName;

  return this.azureBlobProvider.upload(processedFile, blobPath);
}

  // ✨ NUEVO: Múltiples imágenes con optimización
  async uploadMultipleImages(
    files: Express.Multer.File[], 
    options: UploadOptions = {}
  ): Promise<MultipleUploadResult> {
    const { 
      folder, 
      reportId, 
      quality = 'medium' 
    } = options;

    // Validación de tipo y id
    let smartFolder: string;
    if (folder) {
      smartFolder = folder;
    } else if (reportId) {
      smartFolder = this.getSmartFolder('reports', reportId);
    } else {
      throw new BadRequestException('Debes especificar el id del recurso (reportId)');
    }

    // Validaciones globales
    if (files.length > 3) {
      throw new BadRequestException('Máximo 3 imágenes permitidas');
    }

    const totalOriginalSize = files.reduce((sum, file) => sum + file.size, 0);
    if (totalOriginalSize > 20 * 1024 * 1024) { // 20MB total
      throw new BadRequestException('El tamaño total de archivos excede 20MB');
    }

    // Procesar imágenes en paralelo
    const uploadPromises = files.map(async (file, index) => {
      // Validar tipo
      if (!file.mimetype.startsWith('image/')) {
        throw new BadRequestException(`Archivo ${index + 1}: Solo se permiten imágenes`);
      }

      // Comprimir imagen
      const compressed = await this.imageCompressionService.compressImage(
        file.buffer, 
        { quality }
      );

      // Validar reportId antes de usarlo
      if (!reportId) {
        throw new BadRequestException('El id del recurso (reportId) es requerido para el nombre de archivo');
      }
      const fileName = this.getUniqueFileName('report', reportId, index, file.originalname);

      const processedFile = {
        ...file,
        originalname: fileName,
        buffer: compressed.buffer,
        size: compressed.compressedSize
      };

      // Subir a Azure con la ruta completa (folder/filename)
      const blobPath = `${smartFolder}/${fileName}`;
      const uploadResult = await this.azureBlobProvider.upload(processedFile, blobPath);

      return {
        ...uploadResult,
        originalSize: file.size,
        compressedSize: compressed.compressedSize,
        compressionRatio: compressed.compressionRatio,
        imageIndex: index + 1,
        reportId
      };
    });

    const results = await Promise.all(uploadPromises);

    // Calcular estadísticas
    const totalCompressedSize = results.reduce((sum, result) => sum + result.compressedSize, 0);
    const totalSaved = totalOriginalSize - totalCompressedSize;
    const averageCompression = results.reduce((sum, result) => sum + result.compressionRatio, 0) / results.length;

    return {
      message: `${results.length} imágenes subidas y optimizadas correctamente`,
      images: results,
      totalImages: results.length,
      totalOriginalSize,
      totalCompressedSize,
      totalSaved,
      compressionStats: {
        averageCompression: Math.round(averageCompression),
        totalCompressionRatio: Math.round((totalSaved / totalOriginalSize) * 100)
      }
    };
  }

  // Método original para eliminar
  async deleteImage(blobName: string) {
    return this.azureBlobProvider.delete(blobName);
  }

  // ✨ NUEVO: Eliminar múltiples imágenes
  async deleteMultipleImages(blobNames: string[]) {
    const deletePromises = blobNames.map(blobName => 
      this.azureBlobProvider.delete(blobName)
    );

    const results = await Promise.all(deletePromises);
    
    const successful = results.filter(result => result.success).length;
    const failed = results.length - successful;

    return {
      message: `${successful} imágenes eliminadas correctamente${failed > 0 ? `, ${failed} fallaron` : ''}`,
      successful,
      failed,
      details: results
    };
  }

  // Método inteligente para determinar el folder
  private getSmartFolder(type: string, id: string): string {
    if (!type || !id) throw new BadRequestException('Tipo e id son requeridos para la carpeta');
    return `${type}/${id}`;
  }

  private getUniqueFileName(type: string, id: string, index: number, originalName: string): string {
    const timestamp = Date.now();
    const extension = originalName.split('.').pop();
    const randomId = Math.random().toString(36).substring(2, 8);
    return `${type}-${id}-${index + 1}-${timestamp}-${randomId}.${extension}`;
  }

  async uploadImage(file: Express.Multer.File, type: string, id: string, index = 0) {
    const folder = this.getSmartFolder(type, id); // Ej: 'actions/555'
    const fileName = this.getUniqueFileName(type, id, index, file.originalname); // Ej: 'actions-555-1-...jpg'
    return this.azureBlobProvider.upload(file, `${folder}/${fileName}`);
  }

  async uploadSingleVideo(file: Express.Multer.File, folder: string = '') {
  if (!file.mimetype.startsWith('video/')) {
    throw new BadRequestException('Solo se permiten archivos de video');
  }
  if (file.size > 50 * 1024 * 1024) {
    throw new BadRequestException('El archivo excede el tamaño máximo de 50MB');
  }
  
  // Generar nombre único de archivo
  const timestamp = Date.now();
  const randomId = Math.random().toString(36).substring(2, 8);
  const extension = file.originalname.split('.').pop();
  const fileName = `${timestamp}-${randomId}.${extension}`;
  
  // Solo usar folder si se proporciona y no está vacío
  const blobPath = folder ? `${folder}/${fileName}` : fileName;
  
  return this.azureBlobProvider.upload(file, blobPath);
}
}