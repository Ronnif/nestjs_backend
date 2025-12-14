import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

describe('NotificationsController', () => {
  let controller: NotificationsController;

  const mockService = {
    findByUser: jest.fn(),
    findByUserPaged: jest.fn(),
    markAllAsRead: jest.fn(),
    findAll: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationsController],
      providers: [
        { provide: NotificationsService, useValue: mockService },
      ],
    }).compile();

    controller = module.get<NotificationsController>(NotificationsController);

  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getMine', () => {
    it('should return user notifications', async () => {
      const userId = 1;
      const mockNotifications = [{ id: 1, title: 'Test', message: 'Msg' }];
      mockService.findByUser.mockResolvedValue(mockNotifications);

      expect(await controller.getMine(userId)).toEqual(mockNotifications);
      expect(mockService.findByUser).toHaveBeenCalledWith(userId);
    });
  });

  describe('getMinePaged', () => {
    it('should return paginated user notifications', async () => {
      const userId = 1;
      const page = 1;
      const limit = 10;
      const mockResponse = { items: [], total: 0, page: 1, limit: 10 };
      mockService.findByUserPaged.mockResolvedValue(mockResponse);

      expect(await controller.getMinePaged(userId, page, limit)).toEqual(mockResponse);
      expect(mockService.findByUserPaged).toHaveBeenCalledWith(userId, 1, 10);
    });
  });

  describe('markAll', () => {
    it('should mark all notifications as read', async () => {
      const userId = 1;
      const mockResponse = { updated: 5 };
      mockService.markAllAsRead.mockResolvedValue(mockResponse);

      expect(await controller.markAll(userId)).toEqual(mockResponse);
      expect(mockService.markAllAsRead).toHaveBeenCalledWith(userId);
    });
  });

  describe('Admin endpoints', () => {
    it('should return all notifications (admin)', async () => {
      const mockNotifications = [{ id: 1, title: 'Test' }];
      mockService.findAll.mockResolvedValue(mockNotifications);

      expect(await controller.findAllAdmin()).toEqual(mockNotifications);
      expect(mockService.findAll).toHaveBeenCalled();
    });

    it('should return notifications for specific user (admin)', async () => {
      const userId = 2;
      const mockNotifications = [{ id: 1, userId: 2 }];
      mockService.findByUser.mockResolvedValue(mockNotifications);

      expect(await controller.findByUserAdmin(userId)).toEqual(mockNotifications);
      expect(mockService.findByUser).toHaveBeenCalledWith(userId);
    });

    it('should return paginated notifications for specific user (admin)', async () => {
      const userId = 2;
      const page = 1;
      const limit = 10;
      const mockResponse = { items: [], total: 0, page: 1, limit: 10 };
      mockService.findByUserPaged.mockResolvedValue(mockResponse);

      expect(await controller.findByUserPagedAdmin(userId, page, limit)).toEqual(mockResponse);
      expect(mockService.findByUserPaged).toHaveBeenCalledWith(userId, 1, 10);
    });
  });
});