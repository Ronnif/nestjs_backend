import { Test, TestingModule } from '@nestjs/testing';
import { LogsService } from './logs.service';
import { getModelToken } from '@nestjs/mongoose';
import { Log } from './schemas/log.schema';
import { NotFoundException, Logger } from '@nestjs/common';

describe('LogsService', () => {
  let service: LogsService;
  let model: any;

  const mockLog = { _id: '1', action: 'LOGIN', description: 'desc', userId: 1, createdAt: new Date(), updatedAt: new Date() };

  // Helper to create a chainable cursor-like object for list queries
  const createFindChain = (result: any) => {
    const chain: any = {};
    chain.sort = jest.fn().mockReturnValue(chain);
    chain.skip = jest.fn().mockReturnValue(chain);
    chain.limit = jest.fn().mockReturnValue(chain);
    chain.lean = jest.fn().mockReturnValue(chain);
    chain.exec = jest.fn().mockResolvedValue(result);
    return chain;
  };

  const mockLogModel = {
    // Simula el constructor de Mongoose para new this.logModel(dto)
    prototype: {
      save: jest.fn().mockResolvedValue(mockLog),
    },
    // find devuelve un chain que resuelve a array
    find: jest.fn().mockImplementation(() => createFindChain([mockLog])),
    // countDocuments para total
    countDocuments: jest.fn().mockImplementation(() => ({
      exec: jest.fn().mockResolvedValue(1),
    })),
    // findById devuelve un chain que resuelve a un documento
    findById: jest.fn().mockImplementation(() => {
      const chain = { lean: jest.fn().mockReturnThis(), exec: jest.fn().mockResolvedValue(mockLog) };
      return chain;
    }),
    findByIdAndUpdate: jest.fn().mockImplementation(() => ({ exec: jest.fn().mockResolvedValue(mockLog) })),
    findByIdAndDelete: jest.fn().mockImplementation(() => ({ exec: jest.fn().mockResolvedValue(mockLog) })),
  };

  beforeEach(async () => {
  const module: TestingModule = await Test.createTestingModule({
    providers: [
      LogsService,
      {
        provide: getModelToken(Log.name),
        useValue: mockLogModel, // <-- usa solo el objeto mock
      },
    ],
  }).compile();

  service = module.get<LogsService>(LogsService);
  model = module.get(getModelToken(Log.name));
});

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should create a log', async () => {
    const createDto = { action: 'LOGIN' };
    // Simula el constructor y el método save
    const mockSave = jest.fn().mockResolvedValue(mockLog);
    const mockConstructor = jest.fn().mockReturnValue({ save: mockSave });
    (service as any).logModel = mockConstructor;
    expect(await service.create(createDto)).toEqual(mockLog);
    expect(mockConstructor).toHaveBeenCalledWith(createDto);
    expect(mockSave).toHaveBeenCalled();
  });

  it('should create a log with all fields', async () => {
    const createDto = { action: 'LOGIN', description: 'desc', userId: 1 };
    const mockSave = jest.fn().mockResolvedValue(mockLog);
    const mockConstructor = jest.fn().mockReturnValue({ save: mockSave });
    (service as any).logModel = mockConstructor;
    const result = await service.create(createDto);
    expect(result).toEqual(mockLog);
    expect(mockConstructor).toHaveBeenCalledWith(createDto);
    expect(mockSave).toHaveBeenCalled();
  });

  it('should call logger when creating a log', async () => {
    const createDto = { action: 'LOGIN' };
    const loggerSpy = jest.spyOn((service as any).logger, 'log');
    const mockSave = jest.fn().mockResolvedValue(mockLog);
    const mockConstructor = jest.fn().mockReturnValue({ save: mockSave });
    (service as any).logModel = mockConstructor;
    await service.create(createDto);
    expect(loggerSpy).toHaveBeenCalledWith('Log guardado en MongoDB:', mockLog);
  });

  it('should call logger on service instantiation', () => {
    const loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    new LogsService(model);
    expect(loggerSpy).toHaveBeenCalledWith('LogsService conectado a MongoDB');
  });

  it('should find all logs with pagination', async () => {
    expect(await service.findAll({ page: 1, limit: 10 })).toEqual({
      items: [mockLog],
      total: 1,
      page: 1,
      limit: 10,
    });
  });

  it('should handle findAll with no filters', async () => {
    await expect(service.findAll({})).resolves.toEqual({
      items: [mockLog],
      total: 1,
      page: 1,
      limit: 10,
    });
  });

  it('should handle findAll with limit above 100', async () => {
    await expect(service.findAll({ page: 1, limit: 200 })).resolves.toEqual({
      items: [mockLog],
      total: 1,
      page: 1,
      limit: 100,
    });
  });

  it('should handle findAll with page below 1', async () => {
    await expect(service.findAll({ page: -5, limit: 10 })).resolves.toEqual({
      items: [mockLog],
      total: 1,
      page: 1,
      limit: 10,
    });
  });

  it('should call countDocuments with correct filter', async () => {
    const countSpy = jest.spyOn(model, 'countDocuments');
    await service.findAll({ action: 'LOGIN', userId: 1, page: 1, limit: 10 });
    expect(countSpy).toHaveBeenCalledWith({ action: 'LOGIN', userId: 1 });
  });

  it('should call sort, skip, limit, lean, exec in findAll', async () => {
    const chain = createFindChain([mockLog]);
    jest.spyOn(model, 'find').mockReturnValue(chain);
    await service.findAll({ page: 2, limit: 5 });
    expect(chain.sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(chain.skip).toHaveBeenCalledWith(5);
    expect(chain.limit).toHaveBeenCalledWith(5);
    expect(chain.lean).toHaveBeenCalled();
    expect(chain.exec).toHaveBeenCalled();
  });

  it('should find one log', async () => {
    expect(await service.findOne('1')).toEqual(mockLog);
  });

  it('should update a log', async () => {
    expect(await service.update('1', { action: 'LOGOUT' })).toEqual(mockLog);
  });

  it('should remove a log', async () => {
    expect(await service.remove('1')).toBeUndefined();
  });

  it('should throw NotFoundException if log not found (findOne)', async () => {
    jest.spyOn(model, 'findById').mockReturnValueOnce({ lean: jest.fn().mockReturnThis(), exec: jest.fn().mockResolvedValue(null) });
    await expect(service.findOne('notfound')).rejects.toThrow(NotFoundException);
  });

  it('should throw NotFoundException if log not found (update)', async () => {
    jest.spyOn(model, 'findByIdAndUpdate').mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(null) });
    await expect(service.update('notfound', { action: 'ANY' })).rejects.toThrow(NotFoundException);
  });

  it('should throw NotFoundException if log not found (remove)', async () => {
    jest.spyOn(model, 'findByIdAndDelete').mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(null) });
    await expect(service.remove('notfound')).rejects.toThrow(NotFoundException);
  });

  it('should throw NotFoundException if log not found (findOne) with undefined', async () => {
    jest.spyOn(model, 'findById').mockReturnValueOnce({ lean: jest.fn().mockReturnThis(), exec: jest.fn().mockResolvedValue(undefined) });
    await expect(service.findOne('notfound')).rejects.toThrow(NotFoundException);
  });

  it('should throw NotFoundException if log not found (update) with undefined', async () => {
    jest.spyOn(model, 'findByIdAndUpdate').mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(undefined) });
    await expect(service.update('notfound', { action: 'ANY' })).rejects.toThrow(NotFoundException);
  });

  it('should throw NotFoundException if log not found (remove) with undefined', async () => {
    jest.spyOn(model, 'findByIdAndDelete').mockReturnValueOnce({ exec: jest.fn().mockResolvedValue(undefined) });
    await expect(service.remove('notfound')).rejects.toThrow(NotFoundException);
  });

  it('should filter logs by action and userId', async () => {
    const findSpy = jest.spyOn(model, 'find');
    await service.findAll({ action: 'LOGIN', userId: 1, page: 1, limit: 10 });
    expect(findSpy).toHaveBeenCalledWith({ action: 'LOGIN', userId: 1 });
  });

  it('should return empty items if no logs found', async () => {
    jest.spyOn(model, 'find').mockImplementation(() => createFindChain([]));
    jest.spyOn(model, 'countDocuments').mockImplementation(() => ({
      exec: jest.fn().mockResolvedValue(0),
    }));
    const result = await service.findAll({ page: 1, limit: 10 });
    expect(result).toEqual({ items: [], total: 0, page: 1, limit: 10 });
  });

  it('should filter logs only by action', async () => {
    const findSpy = jest.spyOn(model, 'find');
    await service.findAll({ action: 'LOGIN', page: 1, limit: 10 });
    expect(findSpy).toHaveBeenCalledWith({ action: 'LOGIN' });
  });

  it('should filter logs only by userId', async () => {
    const findSpy = jest.spyOn(model, 'find');
    await service.findAll({ userId: 1, page: 1, limit: 10 });
    expect(findSpy).toHaveBeenCalledWith({ userId: 1 });
  });

  it('should throw NotFoundException if findOne called with empty id', async () => {
    await expect(service.findOne('')).rejects.toThrow(NotFoundException);
  });

  it('should throw NotFoundException if update called with empty id', async () => {
    await expect(service.update('', { action: 'ANY' })).rejects.toThrow(NotFoundException);
  });

  it('should throw NotFoundException if remove called with empty id', async () => {
    await expect(service.remove('')).rejects.toThrow(NotFoundException);
  });

  it('should update a log and change action', async () => {
    const updateDto = { action: 'UPDATED_ACTION' };
    jest.spyOn(model, 'findByIdAndUpdate').mockReturnValueOnce({ exec: jest.fn().mockResolvedValue({ ...mockLog, action: 'UPDATED_ACTION' }) });
    const result = await service.update('1', updateDto);
    expect(result.action).toBe('UPDATED_ACTION');
  });

  it('should call findById with correct id', async () => {
    const findByIdSpy = jest.spyOn(model, 'findById');
    await service.findOne('1');
    expect(findByIdSpy).toHaveBeenCalledWith('1');
  });

  it('should call findByIdAndUpdate with correct id and dto', async () => {
    const updateDto = { action: 'LOGOUT' };
    const spy = jest.spyOn(model, 'findByIdAndUpdate');
    await service.update('1', updateDto);
    expect(spy).toHaveBeenCalledWith('1', updateDto, { new: true });
  });

  it('should call findByIdAndDelete with correct id', async () => {
    const spy = jest.spyOn(model, 'findByIdAndDelete');
    await service.remove('1');
    expect(spy).toHaveBeenCalledWith('1');
  });
});