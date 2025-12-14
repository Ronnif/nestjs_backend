import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateRewardDto } from './dto/create-reward.dto';
import { UpdateRewardDto } from './dto/update-reward.dto';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class RewardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtimeGateway: RealtimeGateway,
    private readonly notificationsService: NotificationsService,
  ) {}

  // Crear un nuevo premio (solo admin)
  async create(dto: CreateRewardDto) {
    return this.prisma.reward.create({ data: dto });
  }

  // Listar todos los premios disponibles
  findAll() {
    return this.prisma.reward.findMany({ include: { redemptions: true } });
  }

  // Obtener detalles de un premio específico
  async findOne(id: number) {
    const reward = await this.prisma.reward.findUnique({ where: { id }, include: { redemptions: true } });
    if (!reward) throw new NotFoundException('Reward not found');
    return reward;
  }

  // Actualizar un premio (solo admin)
  async update(id: number, dto: UpdateRewardDto) {
    await this.prisma.reward.update({ where: { id }, data: dto });
    return this.findOne(id);
  }

  // Eliminar un premio (solo admin)
  async remove(id: number) {
    await this.prisma.reward.delete({ where: { id } });
  }

  // Solicitud de canje (usuario)
  async requestRedemption(rewardId: number, userId: number) {
    const reward = await this.prisma.reward.findUnique({ where: { id: rewardId } });
    if (!reward) throw new NotFoundException('Reward not found');

    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    // Suma los puntos del usuario
    const totalPoints = await this.prisma.pointTransaction.aggregate({
      _sum: { points: true },
      where: { userId },
    }).then((res: { _sum: { points: number | null } }) => res._sum.points || 0);

    if (totalPoints < reward.pointsCost) {
      throw new BadRequestException('Not enough points to request this reward');
    }

    // Crea la solicitud de canje en estado pendiente
    const redemption = await this.prisma.rewardRedemptionRequest.create({
      data: {
        userId,
        rewardId,
        status: 'pendiente',
      },
    });

    // Descontar (congelar) los puntos inmediatamente
    await this.prisma.pointTransaction.create({
      data: {
        type: 'redeem_pending',
        points: -reward.pointsCost,
        description: `Puntos congelados por solicitud de canje: ${reward.name}`,
        userId,
      },
    });
    await this.prisma.user.update({
      where: { id: userId },
      data: { totalPoints: { decrement: reward.pointsCost } }
    });

    // Notifica a la entidad sobre nueva solicitud
    this.realtimeGateway.emitRewardRedemptionRequest(redemption);

    // Notifica a todos los usuarios con rol 'entity'
    await this.notificationsService.notifyEntitiesRewardRequest(reward.name, `${user.firstName} ${user.lastName}`);

    return { message: 'Redemption request created and points frozen, pending approval' };
  }

  // Aprobar solicitud (entidad)
  async approveRedemption(requestId: number) {
    const request = await this.prisma.rewardRedemptionRequest.findUnique({ where: { id: requestId } });
    if (!request) throw new NotFoundException('Redemption request not found');
    if (request.status !== 'pendiente') throw new BadRequestException('Request already processed');

    const reward = await this.prisma.reward.findUnique({ where: { id: request.rewardId } });
    if (!reward) throw new NotFoundException('Reward not found');

    // Actualiza el estado de la solicitud
    const updated = await this.prisma.rewardRedemptionRequest.update({
      where: { id: requestId },
      data: { status: 'aprobado' },
    });

    // Notifica al usuario sobre aprobación
    this.realtimeGateway.emitRewardRedemptionUpdate(updated);

    // Notifica a la entidad sobre aprobación del premio
    await this.notificationsService.notifyRewardApproved(request.userId, reward.name);

    return { message: 'Redemption approved. Points were already frozen at request time.' };
  }

  // Rechazar solicitud (entidad)
  async rejectRedemption(requestId: number) {
    const request = await this.prisma.rewardRedemptionRequest.findUnique({ where: { id: requestId } });
    if (!request) throw new NotFoundException('Redemption request not found');
    if (request.status !== 'pendiente') throw new BadRequestException('Request already processed');

    // Obtener el reward antes de usarlo
    const reward = await this.prisma.reward.findUnique({ where: { id: request.rewardId } });
    if (!reward) throw new NotFoundException('Reward not found');

    const updated = await this.prisma.rewardRedemptionRequest.update({
      where: { id: requestId },
      data: { status: 'rechazado' },
    });

    // Devolver los puntos al usuario
    await this.prisma.pointTransaction.create({
      data: {
        type: 'redeem_refund',
        points: reward.pointsCost,
        description: `Devolución de puntos por rechazo de canje: ${reward.name}`,
        userId: request.userId,
      },
    });
    await this.prisma.user.update({
      where: { id: request.userId },
      data: { totalPoints: { increment: reward.pointsCost } }
    });

    // Notifica al usuario sobre rechazo
    this.realtimeGateway.emitRewardRedemptionUpdate(updated);

    // Notifica a la entidad sobre rechazo del premio
    await this.notificationsService.notifyRewardRejected(request.userId, reward.name);

    return { message: 'Redemption request rejected and points refunded' };
  }

  // Obtener historial de canjes del usuario
  async getUserRedemptions(userId: number) {
    return this.prisma.rewardRedemptionRequest.findMany({
      where: { userId },
      include: { reward: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  // Obtener historial de todas las solicitudes de canje (para entidad)
  async getAllRedemptions() {
    return this.prisma.rewardRedemptionRequest.findMany({
      include: { user: true, reward: true },
      orderBy: { createdAt: 'desc' },
    });
  }
}