import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ImagesController } from './images.controller';
import { ImagesService } from './images.service';

describe('ImagesController', () => {
  let controller: ImagesController;
  let service: ImagesService;

  const mockUploadResult = {
    url: 'https://storage.example.com/container/image.jpg',
    blobName: 'image.jpg',
    size: 12345,
    container: 'reports',
    contentType: 'image/jpeg',
    etag: 'etag123',
    lastModified: new Date(),
  };

  const mockMultipleUploadResult = {
    message: '3 imágenes subidas y optimizadas correctamente',
    images: [
      { ...mockUploadResult, imageIndex: 1, originalSize: 15000, compressedSize: 12345, compressionRatio: 18 },
      { ...mockUploadResult, imageIndex: 2, originalSize: 16000, compressedSize: 12000, compressionRatio: 25 },
      { ...mockUploadResult, imageIndex: 3, originalSize: 14000, compressedSize: 11000, compressionRatio: 21 }
    ],
    totalImages: 3,
    totalOriginalSize: 45000,
    totalCompressedSize: 35345,
    totalSaved: 9655,
    compressionStats: {
      averageCompression: 21,
      totalCompressionRatio: 21
    }
  };

  const mockService = {
    uploadSingleImage: jest.fn().mockResolvedValue(mockUploadResult),
    uploadMultipleImages: jest.fn().mockResolvedValue(mockMultipleUploadResult),
    deleteImage: jest.fn().mockResolvedValue({ success: true, message: 'Imagen eliminada correctamente' }),
    deleteMultipleImages: jest.fn().mockResolvedValue({ 
      message: '2 imágenes eliminadas correctamente', 
      successful: 2, 
      failed: 0,
      details: [
        { success: true, message: 'Imagen eliminada correctamente' },
        { success: true, message: 'Imagen eliminada correctamente' }
      ]
    }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ImagesController],
      providers: [{ provide: ImagesService, useValue: mockService }],
    }).compile();

    controller = module.get<ImagesController>(ImagesController);
    service = module.get<ImagesService>(ImagesService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('uploadImage (single)', () => {
    it('should upload a single image and return result', async () => {
      const file: Express.Multer.File = {
        fieldname: 'file',
        originalname: 'image.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: 12345,
        buffer: Buffer.from('test'),
        stream: undefined as any,
        destination: '',
        filename: '',
        path: '',
      };

      const result = await controller.uploadImage(file, 'profile-pictures');
      expect(result).toEqual(mockUploadResult);
      expect(service.uploadSingleImage).toHaveBeenCalledWith(file, 'profile-pictures');
    });

    it('should throw error when no file is provided', async () => {
      await expect(controller.uploadImage(undefined as any, 'reports'))
        .rejects.toThrow(BadRequestException);
    });
  });

  describe('uploadMultipleImages', () => {
    const mockFiles: Express.Multer.File[] = [
      {
        fieldname: 'files',
        originalname: 'image1.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: 15000,
        buffer: Buffer.from('test1'),
        stream: undefined as any,
        destination: '',
        filename: '',
        path: '',
      },
      {
        fieldname: 'files',
        originalname: 'image2.jpg',
        encoding: '7bit',
        mimetype: 'image/jpeg',
        size: 16000,
        buffer: Buffer.from('test2'),
        stream: undefined as any,
        destination: '',
        filename: '',
        path: '',
      }
    ];

    it('should upload multiple images and return results', async () => {
      const result = await controller.uploadMultipleImages(
        mockFiles, 
        'reports', 
        'report-123', 
        'medium'
      );
      
      expect(result).toEqual(mockMultipleUploadResult);
      expect(service.uploadMultipleImages).toHaveBeenCalledWith(mockFiles, {
        folder: 'reports',
        reportId: 'report-123',
        quality: 'medium'
      });
    });

    it('should throw error when no files are provided', async () => {
      await expect(controller.uploadMultipleImages([], 'reports'))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw error when more than 3 files are provided', async () => {
      const tooManyFiles = [...mockFiles, ...mockFiles]; // 4 files
      await expect(controller.uploadMultipleImages(tooManyFiles, 'reports'))
        .rejects.toThrow(BadRequestException);
    });

    it('should use default values when optional params are not provided', async () => {
      await controller.uploadMultipleImages(mockFiles);
      
      expect(service.uploadMultipleImages).toHaveBeenCalledWith(mockFiles, {
        quality: 'medium'  // Solo quality por defecto
        // folder omitido para auto-detección
      });
    });

    it('should allow auto-detection when reportId is provided without folder', async () => {
      await controller.uploadMultipleImages(mockFiles, undefined, 'tip-123');
      
      expect(service.uploadMultipleImages).toHaveBeenCalledWith(mockFiles, {
        reportId: 'tip-123',
        quality: 'medium'
        // folder omitido para auto-detección
      });
    });

    it('should use manual folder when provided', async () => {
      await controller.uploadMultipleImages(mockFiles, 'profiles', 'tip-123', 'high');
      
      expect(service.uploadMultipleImages).toHaveBeenCalledWith(mockFiles, {
        folder: 'profiles',  // Override manual
        reportId: 'tip-123',
        quality: 'high'
      });
    });

    it('should handle different reportId prefixes for auto-detection', async () => {
      await controller.uploadMultipleImages(mockFiles, undefined, 'event-789');
      
      expect(service.uploadMultipleImages).toHaveBeenCalledWith(mockFiles, {
        reportId: 'event-789',
        quality: 'medium'
        // folder omitido - service detectará 'events'
      });
    });
  });

  describe('deleteImage', () => {
    it('should delete a single image and return result', async () => {
      const mockDeleteResult = { success: true, message: 'Imagen eliminada correctamente' };
      const result = await controller.deleteImage({ blobName: 'folder/image.jpg' });
      
      expect(result).toEqual(mockDeleteResult);
      expect(service.deleteImage).toHaveBeenCalledWith('folder/image.jpg');
    });
  });

  describe('deleteMultipleImages', () => {
    it('should delete multiple images and return results', async () => {
      const blobNames = ['image1.jpg', 'image2.jpg'];
      const result = await controller.deleteMultipleImages(blobNames);
      
      expect(result.successful).toBe(2);
      expect(result.failed).toBe(0);
      expect(service.deleteMultipleImages).toHaveBeenCalledWith(blobNames);
    });

    it('should throw error when no blob names are provided', async () => {
      await expect(controller.deleteMultipleImages([]))
        .rejects.toThrow(BadRequestException);
    });
  });
});