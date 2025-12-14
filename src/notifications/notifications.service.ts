import { Injectable, NotFoundException, BadRequestException, Inject, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject('FCM') private readonly fcm: typeof import('firebase-admin'),
  ) {}

  // Uso interno desde otros servicios
  async create(dto: CreateNotificationDto) {
    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) throw new BadRequestException('User not found');

    const notification = await this.prisma.notification.create({
      data: {
        userId: dto.userId,
        title: dto.title,
        message: dto.message,
        type: dto.type || 'system',
      },
    });

    if (user.pushToken) {
      try {
        await this.fcm.messaging().send({
          token: user.pushToken,
          notification: {
            title: dto.title,
            body: dto.message,
          },
          data: {
            notificationId: notification.id.toString(),
            type: notification.type || 'system',
          },
        });
      } catch (error) {
        this.logger.warn(`Failed to send push notification to user ${dto.userId}: ${(error as Error).message}`);
      }
    }
    return notification;
  }

  // Helpers opcionales
  async notifyRewardApproved(userId: number, rewardName: string) {
    return this.create({
      userId,
      title: 'Canje aprobado',
      message: `Tu canje de ${rewardName} fue aprobado.`,
      type: 'reward',
    });
  }

  async notifyRewardRejected(userId: number, rewardName: string) {
    return this.create({
      userId,
      title: 'Canje rechazado',
      message: `Tu canje de ${rewardName} fue rechazado.`,
      type: 'reward',
    });
  }

  async notifyNewTipBroadcast(userIds: number[], tipTitle: string) {
    // Enviar en paralelo
    await Promise.all(
      userIds.map(id =>
        this.create({
          userId: id,
          title: 'Nuevo tip disponible',
            message: `Se publicó: ${tipTitle}`,
          type: 'tip',
        }),
      ),
    );
  }

  async notifyEntitiesRewardRequest(rewardName: string, userName: string) {
    const entities = await this.prisma.user.findMany({
      where: { role: 'entity' },
      select: { id: true },
    });
    await Promise.all(
      entities.map(entity =>
        this.create({
          userId: entity.id,
          title: 'Nueva solicitud de canje',
          message: `${userName} ha solicitado el canje de: ${rewardName}`,
          type: 'reward',
        })
      )
    );
  }

  // Consultas (limitar findAll a admin)
  findAll() {
    return this.prisma.notification.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: number) {
    const notification = await this.prisma.notification.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!notification) throw new NotFoundException('Notification not found');
    return notification;
  }

  async update(id: number, dto: UpdateNotificationDto) {
    const exists = await this.prisma.notification.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Notification not found');
    
    await this.prisma.notification.update({ where: { id }, data: dto });
    return this.findOne(id);
  }

  async remove(id: number) {
    const exists = await this.prisma.notification.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('Notification not found');
    
    await this.prisma.notification.delete({ where: { id } });
  }

  async findByUser(userId: number) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: { user: true },
    });
  }

  async markAllAsRead(userId: number) {
    const result = await this.prisma.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
    return { updated: result.count };
  }

  async findByUserPaged(userId: number, page: number, limit: number) {
    const [items, total] = await Promise.all([
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        include: { user: true },
      }),
      this.prisma.notification.count({ where: { userId } }),
    ]);
    return { items, total, page, limit };
  }
}