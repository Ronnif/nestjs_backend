import { Test, TestingModule } from '@nestjs/testing';
import { TipsController } from './tips.controller';
import { TipsService } from './tips.service';
import { ImagesService } from '../images/images.service';
import { CreateTipDto } from './dto/create-tip.dto';
import { UpdateTipDto } from './dto/update-tip.dto';

describe('TipsController', () => {
  let controller: TipsController;
  let service: TipsService;
  let imagesService: ImagesService;

  const mockTip = { id: 1, title: 'Test', content: 'Content', imageUrl: null };

  const mockService = {
    create: jest.fn().mockResolvedValue(mockTip),
    findAll: jest.fn().mockResolvedValue({ items: [mockTip], total: 1, page: 1, limit: 10 }),
    findOne: jest.fn().mockResolvedValue(mockTip),
    update: jest.fn().mockResolvedValue(mockTip),
    remove: jest.fn().mockResolvedValue(undefined),
  };

  const mockImagesService = {
    uploadSingleImage: jest.fn().mockResolvedValue({ url: 'http://image.url/test.png' }),
  };

  const mockUser = { id: 99, role: 'entity' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TipsController],
      providers: [
        { provide: TipsService, useValue: mockService },
        { provide: ImagesService, useValue: mockImagesService },
      ],
    }).compile();

    controller = module.get<TipsController>(TipsController);
    service = module.get<TipsService>(TipsService);
    imagesService = module.get<ImagesService>(ImagesService);
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create a tip without image', async () => {
    const dto: CreateTipDto = { title: 'Test', content: 'Content', category: 'Test Category' };
    expect(await controller.create(null as any, dto, mockUser)).toEqual(mockTip);
    expect(service.create).toHaveBeenCalledWith(dto, mockUser.id);
  });

  it('should create a tip with image', async () => {
    const dto: CreateTipDto = { title: 'Test', content: 'Content', category: 'Test Category' };
    const file = { originalname: 'test.png' } as Express.Multer.File;
    const expectedDto = { ...dto, imageUrl: 'http://image.url/test.png' };
    await controller.create(file, dto, mockUser);
    expect(imagesService.uploadSingleImage).toHaveBeenCalledWith(file, 'tips');
    expect(service.create).toHaveBeenCalledWith(expectedDto, mockUser.id);
  });

  it('should handle image upload failure gracefully', async () => {
    (imagesService.uploadSingleImage as jest.Mock).mockRejectedValueOnce(new Error('Upload failed'));
    const dto: CreateTipDto = { title: 'Test', content: 'Content', category: 'Test Category' };
    const file = { originalname: 'fail.png' } as Express.Multer.File;
    await expect(controller.create(file, dto, mockUser)).rejects.toThrow('Upload failed');
  });

  it('should return all tips with default query', async () => {
    expect(await controller.findAll({})).toEqual({ items: [mockTip], total: 1, page: 1, limit: 10 });
    expect(service.findAll).toHaveBeenCalledWith({});
  });

  it('should return all tips with custom query', async () => {
    const query = { page: 2, limit: 5 };
    expect(await controller.findAll(query)).toEqual({ items: [mockTip], total: 1, page: 1, limit: 10 });
    expect(service.findAll).toHaveBeenCalledWith(query);
  });

  it('should return one tip by id', async () => {
    expect(await controller.findOne(1)).toEqual(mockTip);
    expect(service.findOne).toHaveBeenCalledWith(1);
  });

  it('should update a tip without image', async () => {
    const dto: UpdateTipDto = { title: 'Updated' };
    expect(await controller.update(1, null as any, dto, mockUser)).toEqual(mockTip);
    expect(service.update).toHaveBeenCalledWith(1, dto, mockUser.id);
  });

  it('should update a tip with image', async () => {
    const dto: UpdateTipDto = { title: 'Updated with image' };
    const file = { originalname: 'update.png' } as Express.Multer.File;
    const expectedDto = { ...dto, imageUrl: 'http://image.url/test.png' };
    await controller.update(1, file, dto, mockUser);
    expect(imagesService.uploadSingleImage).toHaveBeenCalledWith(file, 'tips');
    expect(service.update).toHaveBeenCalledWith(1, expectedDto, mockUser.id);
  });

  it('should remove a tip', async () => {
    expect(await controller.remove(1, mockUser)).toBeUndefined();
    expect(service.remove).toHaveBeenCalledWith(1, mockUser.id);
  });

  it('should remove a tip with different id', async () => {
    expect(await controller.remove(3, mockUser)).toBeUndefined();
    expect(service.remove).toHaveBeenCalledWith(3, mockUser.id);
  });

  it('should call findOne with correct id', async () => {
    await controller.findOne(5);
    expect(service.findOne).toHaveBeenCalledWith(5);
  });

  it('should throw error if update fails', async () => {
    (service.update as jest.Mock).mockRejectedValueOnce(new Error('Update failed'));
    const dto: UpdateTipDto = { title: 'Fail' };
    await expect(controller.update(1, null as any, dto, mockUser)).rejects.toThrow('Update failed');
  });

  it('should throw error if remove fails', async () => {
    (service.remove as jest.Mock).mockRejectedValueOnce(new Error('Remove failed'));
    await expect(controller.remove(1, mockUser)).rejects.toThrow('Remove failed');
  });
});