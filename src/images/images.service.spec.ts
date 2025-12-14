import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException } from '@nestjs/common';
import { ImagesService } from './images.service';
import { AzureBlobProvider } from './azure/azure-blob.provider';
import { ImageCompressionService } from './services/image-compression.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ImagesService', () => {
  let service: ImagesService;
  let azureProvider: AzureBlobProvider;
  let compressionService: ImageCompressionService;

  const mockUploadResult = {
    container: 'test-container',
    blobName: 'folder/image.jpg',
    url: 'https://storage.example.com/container/image.jpg',
    size: 12345,
    contentType: 'image/jpeg',
    etag: 'etag123',
    lastModified: new Date(),
  };

  const mockCompressionResult = {
    buffer: Buffer.from('compressed'),
    originalSize: 15000,
    compressedSize: 12000,
    compressionRatio: 20,
    format: 'jpeg'
  };

  const mockAzureProvider = {
    upload: jest.fn().mockResolvedValue(mockUploadResult),
    delete: jest.fn().mockResolvedValue({ success: true, message: 'Imagen eliminada correctamente' }),
  };

  const mockCompressionService = {
    compressImage: jest.fn().mockResolvedValue(mockCompressionResult),
    optimizeForMobile: jest.fn().mockResolvedValue(mockCompressionResult),
    createThumbnail: jest.fn().mockResolvedValue(Buffer.from('thumbnail')),
  };

  const mockPrismaService = {
    image: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    // ...agrega otros métodos si los usas...
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ImagesService,
        { provide: AzureBlobProvider, useValue: mockAzureProvider },
        { provide: ImageCompressionService, useValue: mockCompressionService },
        { provide: PrismaService, useValue: mockPrismaService }, // <-- agrega aquí el mock
      ],
    }).compile();

    service = module.get<ImagesService>(ImagesService);
    azureProvider = module.get<AzureBlobProvider>(AzureBlobProvider);
    compressionService = module.get<ImageCompressionService>(ImageCompressionService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('uploadSingleImage', () => {
    const mockFile: Express.Multer.File = {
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

    it('should upload a small image without compression', async () => {
      const smallFile = { ...mockFile, size: 1000000 }; // 1MB
      const result = await service.uploadSingleImage(smallFile, 'reports');
      expect(result).toEqual(mockUploadResult);
      expect(compressionService.compressImage).not.toHaveBeenCalled();
      expect(azureProvider.upload).toHaveBeenCalledWith(
        smallFile,
        expect.stringMatching(/^reports\/\d+-[a-z0-9]{6}\.jpg$/)
      );
    });

    it('should compress large images before upload', async () => {
      const largeFile = { ...mockFile, size: 9 * 1024 * 1024 }; // 9MB
      await service.uploadSingleImage(largeFile, 'reports');
      expect(compressionService.compressImage).toHaveBeenCalledWith(largeFile.buffer);
      expect(azureProvider.upload).toHaveBeenCalledWith(
        expect.objectContaining({
          buffer: mockCompressionResult.buffer,
          size: mockCompressionResult.compressedSize
        }),
        expect.stringMatching(/^reports\/\d+-[a-z0-9]{6}\.jpg$/)
      );
    });

    it('should throw error for non-image files', async () => {
      const nonImageFile = { ...mockFile, mimetype: 'text/plain' };
      await expect(service.uploadSingleImage(nonImageFile, 'reports'))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw error for files exceeding 20MB', async () => {
      const tooLargeFile = { ...mockFile, size: 21 * 1024 * 1024 }; // 21MB
      await expect(service.uploadSingleImage(tooLargeFile, 'reports'))
        .rejects.toThrow(BadRequestException);
    });

    it('should handle exactly 8MB files without compression', async () => {
      const exactFile = { ...mockFile, size: 8 * 1024 * 1024 };
      await service.uploadSingleImage(exactFile, 'reports');
      expect(compressionService.compressImage).not.toHaveBeenCalled();
    });

    it('should compress files just above 8MB threshold', async () => {
      const slightlyOverFile = { ...mockFile, size: 8 * 1024 * 1024 + 1 };
      await service.uploadSingleImage(slightlyOverFile, 'reports');
      expect(compressionService.compressImage).toHaveBeenCalled();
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

    it('should upload multiple images with compression and statistics', async () => {
      const result = await service.uploadMultipleImages(mockFiles, {
        folder: 'reports',
        reportId: 'report-123',
        quality: 'medium'
      });

      expect(result.totalImages).toBe(2);
      expect(result.totalOriginalSize).toBe(31000);
      expect(result.compressionStats.averageCompression).toBeDefined();
      expect(compressionService.compressImage).toHaveBeenCalledTimes(2);
      expect(azureProvider.upload).toHaveBeenCalledTimes(2);
    });

    it('should throw error when more than 3 files', async () => {
      const tooManyFiles = [...mockFiles, ...mockFiles]; // 4 files
      await expect(service.uploadMultipleImages(tooManyFiles))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw error when total size exceeds 20MB', async () => {
      const largeFiles = mockFiles.map(file => ({ ...file, size: 11 * 1024 * 1024 })); // 11MB each
      await expect(service.uploadMultipleImages(largeFiles))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw error for non-image files in batch', async () => {
      const mixedFiles = [
        mockFiles[0],
        { ...mockFiles[1], mimetype: 'text/plain' }
      ];
      await expect(service.uploadMultipleImages(mixedFiles))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw error if neither folder nor reportId is provided', async () => {
      await expect(service.uploadMultipleImages(mockFiles, {}))
        .rejects.toThrow(BadRequestException);
    });

    it('should throw error if reportId is missing when generating filename', async () => {
      await expect(service.uploadMultipleImages(mockFiles, { folder: 'reports' }))
        .rejects.toThrow(BadRequestException);
    });

    it('should generate unique filenames with reportId', async () => {
      await service.uploadMultipleImages(mockFiles, {
        folder: 'reports',
        reportId: 'report-123'
      });

      const uploadMock = azureProvider.upload as jest.Mock;
      const firstCall = uploadMock.mock.calls[0][0];
      const secondCall = uploadMock.mock.calls[1][0];
      expect(firstCall.originalname).toMatch(/^report-report-123-1-/);
      expect(secondCall.originalname).toMatch(/^report-report-123-2-/);

      const firstBlobPath = uploadMock.mock.calls[0][1];
      const secondBlobPath = uploadMock.mock.calls[1][1];
      expect(firstBlobPath).toMatch(/^reports\/report-report-123-1-/);
      expect(secondBlobPath).toMatch(/^reports\/report-report-123-2-/);
    });

    it('should use quality option when compressing images', async () => {
      await service.uploadMultipleImages(mockFiles, {
        folder: 'reports',
        reportId: 'report-123',
        quality: 'high'
      });
      expect(compressionService.compressImage).toHaveBeenCalledWith(mockFiles[0].buffer, { quality: 'high' });
      expect(compressionService.compressImage).toHaveBeenCalledWith(mockFiles[1].buffer, { quality: 'high' });
    });

    it('should handle exactly 3 files successfully', async () => {
      const threeFiles = [...mockFiles, { ...mockFiles[0] }];
      const result = await service.uploadMultipleImages(threeFiles, {
        folder: 'reports',
        reportId: 'report-123'
      });
      expect(result.totalImages).toBe(3);
    });

    it('should calculate compression statistics correctly', async () => {
      const result = await service.uploadMultipleImages(mockFiles, {
        folder: 'reports',
        reportId: 'report-123'
      });
      
      expect(result.totalCompressedSize).toBe(24000); // 2 * 12000
      expect(result.totalSaved).toBe(7000); // 31000 - 24000
      expect(result.compressionStats.totalCompressionRatio).toBe(23); // rounded
    });

    it('should use reportId to generate folder when folder not provided', async () => {
      await service.uploadMultipleImages(mockFiles, {
        reportId: 'report-123'
      });
      
      const uploadMock = azureProvider.upload as jest.Mock;
      const firstBlobPath = uploadMock.mock.calls[0][1];
      expect(firstBlobPath).toMatch(/^reports\/report-123\//);
    });
  });

  describe('deleteImage', () => {
    it('should delete a single image', async () => {
      const mockDeleteResult = { success: true, message: 'Imagen eliminada correctamente' };
      const result = await service.deleteImage('folder/image.jpg');
      expect(result).toEqual(mockDeleteResult);
      expect(azureProvider.delete).toHaveBeenCalledWith('folder/image.jpg');
    });

    it('should handle delete errors', async () => {
      mockAzureProvider.delete.mockResolvedValueOnce({ success: false, message: 'Error deleting' });
      const result = await service.deleteImage('folder/image.jpg');
      expect(result.success).toBe(false);
    });
  });

  describe('deleteMultipleImages', () => {
    it('should delete multiple images and return statistics', async () => {
      const blobNames = ['image1.jpg', 'image2.jpg'];
      const result = await service.deleteMultipleImages(blobNames);
      expect(result.successful).toBe(2);
      expect(result.failed).toBe(0);
      expect(azureProvider.delete).toHaveBeenCalledTimes(2);
    });

    it('should handle partial failures', async () => {
      mockAzureProvider.delete
        .mockResolvedValueOnce({ success: true, message: 'OK' })
        .mockResolvedValueOnce({ success: false, message: 'Error' });

      const blobNames = ['image1.jpg', 'image2.jpg'];
      const result = await service.deleteMultipleImages(blobNames);
      expect(result.successful).toBe(1);
      expect(result.failed).toBe(1);
    });

    it('should return correct details for each deletion', async () => {
      mockAzureProvider.delete
        .mockResolvedValueOnce({ success: true, message: 'Deleted' })
        .mockResolvedValueOnce({ success: false, message: 'Not found' });

      const blobNames = ['image1.jpg', 'image2.jpg'];
      const result = await service.deleteMultipleImages(blobNames);
      expect(result.details).toEqual([
        { success: true, message: 'Deleted' },
        { success: false, message: 'Not found' }
      ]);
    });

    it('should handle empty blob names array', async () => {
      const result = await service.deleteMultipleImages([]);
      expect(result.successful).toBe(0);
      expect(result.failed).toBe(0);
    });
  });

  describe('getSmartFolder', () => {
    it('should return correct folder path', () => {
      // @ts-ignore: testing private method
      expect(service['getSmartFolder']('reports', 'id123')).toBe('reports/id123');
    });

    it('should throw error if type or id is missing', () => {
      // @ts-ignore: testing private method
      expect(() => service['getSmartFolder']('', 'id123')).toThrow(BadRequestException);
      // @ts-ignore: testing private method
      expect(() => service['getSmartFolder']('reports', '')).toThrow(BadRequestException);
    });

    it('should handle different folder types', () => {
      // @ts-ignore: testing private method
      expect(service['getSmartFolder']('actions', 'action-1')).toBe('actions/action-1');
      // @ts-ignore: testing private method
      expect(service['getSmartFolder']('profiles', 'user-99')).toBe('profiles/user-99');
    });
  });

  describe('getUniqueFileName', () => {
    it('should generate a unique filename', () => {
      // @ts-ignore: testing private method
      const name = service['getUniqueFileName']('report', 'id123', 0, 'image.jpg');
      expect(name).toMatch(/^report-id123-1-\d+-[a-z0-9]{6}\.jpg$/);
    });

    it('should preserve file extension', () => {
      // @ts-ignore: testing private method
      const name = service['getUniqueFileName']('report', 'id123', 0, 'image.png');
      expect(name.endsWith('.png')).toBe(true);
    });

    it('should handle different indices', () => {
      // @ts-ignore: testing private method
      const name1 = service['getUniqueFileName']('report', 'id123', 0, 'image.jpg');
      // @ts-ignore: testing private method
      const name2 = service['getUniqueFileName']('report', 'id123', 5, 'image.jpg');
      expect(name1).toContain('-1-');
      expect(name2).toContain('-6-');
    });
  });

  describe('uploadImage', () => {
    const mockFile: Express.Multer.File = {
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

    it('should call azureBlobProvider.upload with correct folder and filename', async () => {
      await service.uploadImage(mockFile, 'actions', '555', 0);
      const uploadMock = azureProvider.upload as jest.Mock;
      const call = uploadMock.mock.calls[0];
      expect(call[1]).toMatch(/^actions\/555\/actions-555-1-/);
    });

    it('should handle different resource types', async () => {
      await service.uploadImage(mockFile, 'tips', '789', 2);
      const uploadMock = azureProvider.upload as jest.Mock;
      const call = uploadMock.mock.calls[0];
      expect(call[1]).toMatch(/^tips\/789\/tips-789-3-/);
    });
  });
});