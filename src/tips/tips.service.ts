import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTipDto } from './dto/create-tip.dto';
import { UpdateTipDto } from './dto/update-tip.dto';
import { ListTipsQuery } from './dto/list-tips.query';
import { Prisma } from '@prisma/client';

@Injectable()
export class TipsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateTipDto, userId: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'entity') {
      throw new ForbiddenException('Solo la entidad puede agregar tips');
    }
    return this.prisma.tip.create({
      data: { ...dto, createdById: userId },
    });
  }

  async findAll(query: ListTipsQuery) {
    const page = query.page || 1;
    const limit = Math.min(query.limit || 10, 100);

    const where: Prisma.TipWhereInput = query.search
      ? {
          OR: [
            { title: { contains: query.search, mode: Prisma.QueryMode.insensitive } },
            { content: { contains: query.search, mode: Prisma.QueryMode.insensitive } },
          ],
        }
      : {};

    const [items, total] = await Promise.all([
      this.prisma.tip.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.tip.count({ where }),
    ]);

    return { items, total, page, limit };
  }

  async findOne(id: number) {
    const tip = await this.prisma.tip.findUnique({ where: { id } });
    if (!tip) throw new NotFoundException('Tip not found');
    return tip;
  }

  async update(id: number, dto: UpdateTipDto, userId: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'entity') {
      throw new ForbiddenException('Solo la entidad puede editar tips');
    }
    
    // Verifica que el tip existe
    await this.findOne(id);
    
    await this.prisma.tip.update({ where: { id }, data: dto });
    return this.findOne(id);
  }

  async remove(id: number, userId: number) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'entity') {
      throw new ForbiddenException('Solo la entidad puede eliminar tips');
    }
    
    // Verifica que el tip existe
    await this.findOne(id);
    
    await this.prisma.tip.delete({ where: { id } });
  }
}