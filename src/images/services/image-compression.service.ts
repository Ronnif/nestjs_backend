import { Injectable } from '@nestjs/common';
import sharp from 'sharp';

export interface CompressionOptions {
  quality?: 'low' | 'medium' | 'high';
  maxWidth?: number;
  maxHeight?: number;
  forceFormat?: 'jpeg' | 'png' | 'webp';
}

export interface CompressionResult {
  buffer: Buffer;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  format: string;
}

@Injectable()
export class ImageCompressionService {
  
  async compressImage(
    fileBuffer: Buffer, 
    options: CompressionOptions = {}
  ): Promise<CompressionResult> {
    const originalSize = fileBuffer.length;
    
    // Configuraciones por calidad
    const qualitySettings = {
      low: { quality: 60, maxWidth: 1280, maxHeight: 720 },
      medium: { quality: 80, maxWidth: 1920, maxHeight: 1080 },
      high: { quality: 90, maxWidth: 2560, maxHeight: 1440 }
    };
    
    const settings = qualitySettings[options.quality || 'medium'];
    
    let sharpInstance = sharp(fileBuffer) // ✅ Ahora funciona correctamente
      .resize(
        options.maxWidth || settings.maxWidth,
        options.maxHeight || settings.maxHeight,
        { 
          fit: 'inside',
          withoutEnlargement: true 
        }
      );

    // Formato y compresión
    if (options.forceFormat === 'jpeg') {
      sharpInstance = sharpInstance.jpeg({ quality: settings.quality });
    } else if (options.forceFormat === 'png') {
      sharpInstance = sharpInstance.png({ quality: settings.quality });
    } else if (options.forceFormat === 'webp') {
      sharpInstance = sharpInstance.webp({ quality: settings.quality });
    } else {
      // Auto-detectar mejor formato
      sharpInstance = sharpInstance.jpeg({ quality: settings.quality });
    }

    const compressedBuffer = await sharpInstance.toBuffer();
    const compressedSize = compressedBuffer.length;
    
    return {
      buffer: compressedBuffer,
      originalSize,
      compressedSize,
      compressionRatio: Math.round(((originalSize - compressedSize) / originalSize) * 100),
      format: options.forceFormat || 'jpeg'
    };
  }

  async optimizeForMobile(fileBuffer: Buffer): Promise<CompressionResult> {
    return this.compressImage(fileBuffer, {
      quality: 'medium',
      maxWidth: 1920,
      maxHeight: 1080,
      forceFormat: 'jpeg'
    });
  }

  async createThumbnail(fileBuffer: Buffer, size: number = 300): Promise<Buffer> {
    return sharp(fileBuffer) // ✅ Ahora funciona correctamente
      .resize(size, size, { fit: 'cover' })
      .jpeg({ quality: 75 })
      .toBuffer();
  }
}