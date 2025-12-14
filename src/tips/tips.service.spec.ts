import { Test, TestingModule } from '@nestjs/testing';
import { TipsService } from './tips.service';
import { PrismaService } from '../prisma/prisma.service';

describe('TipsService', () => {
  let service: TipsService;
  let prisma: any;

  const mockTip = {
    id: 1,
    title: 'Test',
    content: 'Content',
    imageUrl: undefined,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockUserId = 99;

  const prismaMock = {
    tip: {
      create: jest.fn().mockResolvedValue(mockTip),
      findMany: jest.fn().mockResolvedValue([mockTip]),
      count: jest.fn().mockResolvedValue(1),
      findUnique: jest.fn().mockResolvedValue(mockTip),
      update: jest.fn().mockResolvedValue(mockTip),
      delete: jest.fn().mockResolvedValue(undefined),
    },
    user: {
      findUnique: jest.fn().mockResolvedValue({ id: mockUserId, role: 'entity' }),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TipsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<TipsService>(TipsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a tip', async () => {
    const dto = { title: 'Test', content: 'Content', category: 'General' }; // Add category
    expect(await service.create(dto, mockUserId)).toEqual(mockTip);
    expect(prisma.tip.create).toHaveBeenCalledWith({ data: { ...dto, createdById: mockUserId } });
  });

  it('should find all tips with pagination', async () => {
    const result = await service.findAll({ page: 1, limit: 10 });
    expect(result.items).toEqual([mockTip]);
    expect(result.total).toBe(1);
    expect(prisma.tip.findMany).toHaveBeenCalled();
    expect(prisma.tip.count).toHaveBeenCalled();
  });

  it('should find one tip', async () => {
    expect(await service.findOne(1)).toEqual(mockTip);
    expect(prisma.tip.findUnique).toHaveBeenCalledWith({ where: { id: 1 } });
  });

  it('should update a tip', async () => {
    expect(await service.update(1, { title: 'Updated' }, mockUserId)).toEqual(mockTip);
    expect(prisma.tip.update).toHaveBeenCalledWith({ where: { id: 1 }, data: { title: 'Updated' } });
  });

  it('should remove a tip', async () => {
    expect(await service.remove(1, mockUserId)).toBeUndefined();
    expect(prisma.tip.delete).toHaveBeenCalledWith({ where: { id: 1 } });
  });
});