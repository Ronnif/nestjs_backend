import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePointTransactionDto } from './dto/create-point-transaction.dto';
import { UpdatePointTransactionDto } from './dto/update-point-transaction.dto';

@Injectable()
export class PointsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePointTransactionDto) {
    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) throw new BadRequestException('User not found');
    return this.prisma.pointTransaction.create({
      data: {
        ...dto,
        userId: dto.userId,
      },
    });
  }

  findAll() {
    return this.prisma.pointTransaction.findMany({ include: { user: true } });
  }

  async findAllByUser(userId: number) {
    return this.prisma.pointTransaction.findMany({
      where: { userId },
      orderBy: { id: 'desc' },
      include: { user: true },
    });
  }

  async findOne(id: number) {
    const transaction = await this.prisma.pointTransaction.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!transaction) throw new NotFoundException('Transaction not found');
    return transaction;
  }

  async update(id: number, dto: UpdatePointTransactionDto) {
    await this.prisma.pointTransaction.update({ where: { id }, data: dto });
    return this.findOne(id);
  }

  async remove(id: number) {
    await this.prisma.pointTransaction.delete({ where: { id } });
  }

  async getTotalPoints(userId: number): Promise<number> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    return user?.totalPoints || 0;
  }

  async awardPoints(dto: CreatePointTransactionDto) {
    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) throw new BadRequestException('User not found');
    // Suma los puntos al usuario
    await this.prisma.user.update({
      where: { id: dto.userId },
      data: { totalPoints: { increment: dto.points } },
    });
    // Crea la transacción de puntos
    return this.prisma.pointTransaction.create({
      data: {
        ...dto,
        userId: dto.userId,
      },
    });
  }
}