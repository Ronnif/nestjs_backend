import { Test, TestingModule } from '@nestjs/testing';
import { LogsController } from './logs.controller';
import { LogsService } from './logs.service';
import { CreateLogDto } from './dto/create-log.dto';
import { UpdateLogDto } from './dto/update-log.dto';
import { NotFoundException } from '@nestjs/common';

describe('LogsController', () => {
  let controller: LogsController;
  let service: LogsService;

  const mockLog = { _id: '1', action: 'LOGIN', description: 'desc', userId: 1, createdAt: new Date(), updatedAt: new Date() };

  const mockService = {
    create: jest.fn().mockResolvedValue(mockLog),
    findAll: jest.fn().mockResolvedValue({ items: [mockLog], total: 1, page: 1, limit: 10 }),
    findOne: jest.fn().mockResolvedValue(mockLog),
    update: jest.fn().mockResolvedValue(mockLog),
    remove: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LogsController],
      providers: [{ provide: LogsService, useValue: mockService }],
    }).compile();

    controller = module.get<LogsController>(LogsController);
    service = module.get<LogsService>(LogsService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create a log', async () => {
    const dto: CreateLogDto = { action: 'LOGIN' };
    expect(await controller.create(dto)).toEqual(mockLog);
    expect(service.create).toHaveBeenCalledWith(dto);
  });

  it('should return all logs', async () => {
    expect(await controller.findAll({})).toEqual({ items: [mockLog], total: 1, page: 1, limit: 10 });
    expect(service.findAll).toHaveBeenCalled();
  });

  it('should return one log', async () => {
    expect(await controller.findOne('1')).toEqual(mockLog);
    expect(service.findOne).toHaveBeenCalledWith('1');
  });

  it('should update a log', async () => {
    const dto: UpdateLogDto = { action: 'LOGOUT' };
    expect(await controller.update('1', dto)).toEqual(mockLog);
    expect(service.update).toHaveBeenCalledWith('1', dto);
  });

  it('should remove a log', async () => {
    expect(await controller.remove('1')).toBeUndefined();
    expect(service.remove).toHaveBeenCalledWith('1');
  });

  it('should throw NotFoundException if log not found (findOne)', async () => {
    jest.spyOn(service, 'findOne').mockRejectedValue(new NotFoundException());
    await expect(controller.findOne('notfound')).rejects.toThrow(NotFoundException);
  });

  it('should call service.findAll with filters', async () => {
    const query = { action: 'LOGIN', userId: 1, page: 2, limit: 5 };
    await controller.findAll(query);
    expect(service.findAll).toHaveBeenCalledWith(query);
  });
});