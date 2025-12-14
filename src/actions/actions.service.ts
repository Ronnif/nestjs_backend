import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { CreateActionDto } from './dto/create-action.dto';
import { UpdateActionDto } from './dto/update-action.dto';
import { PointsService } from '../points/points.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';

@Injectable()
export class ActionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pointsService: PointsService,
    private readonly realtimeGateway: RealtimeGateway,
  ) {}

  async create(createActionDto: CreateActionDto): Promise<any> {
    const user = await this.prisma.user.findUnique({ where: { id: createActionDto.userId } });
    if (!user) {
      throw new BadRequestException('User not found');
    }
    const action = await this.prisma.action.create({
  data: {
    description: createActionDto.description,
    location: createActionDto.location,
    imageUrls: createActionDto.imageUrls,
    videoUrls: createActionDto.videoUrls,
    userId: createActionDto.userId,
    latitude: Number(createActionDto.latitude), 
    longitude: Number(createActionDto.longitude), 
  },
  include: { user: true },
});

    await this.pointsService.awardPoints({
    userId: user.id,
    type: 'accion',
    points: 30,
    description: `Puntos por acción positiva`,
  });

    // Emitir evento por websocket
    this.realtimeGateway.emitActionUpdate(action);

    return action;
  }

  findAll(): Promise<any[]> {
    return this.prisma.action.findMany({ include: { user: true } });
  }

  async findOne(id: number): Promise<any> {
    const action = await this.prisma.action.findUnique({
      where: { id },
      include: { user: true },
    });
    if (!action) throw new NotFoundException('Action not found');
    return action;
  }

  async update(id: number, updateActionDto: UpdateActionDto): Promise<any> {
    await this.prisma.action.update({
      where: { id },
      data: updateActionDto,
    });
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    await this.prisma.action.delete({ where: { id } });
  }
}