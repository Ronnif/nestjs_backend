import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    const exists = await this.prisma.user.findFirst({
      where: {
        OR: [{ dni: dto.dni }, { phone: dto.phone }],
      },
    });
    if (exists) throw new ConflictException('DNI or phone already exists');

    const hashed = await bcrypt.hash(dto.password, 10);
    try {
      const saved = await this.prisma.user.create({
        data: { ...dto, password: hashed },
      });
      const { password, ...safe } = saved;
      return safe;
    } catch (e: any) {
      if (e?.code === 'P2002') throw new ConflictException('DNI or phone already exists');
      throw e;
    }
  }

  async findAll() {
    return this.prisma.user.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        dni: true,
        role: true,
        totalPoints: true,
        currentLevel: true,
        district: true,
        username: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
        pushToken: true,
      },
    });
  }

  async findOne(id: number) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        dni: true,
        role: true,
        totalPoints: true,
        currentLevel: true,
        district: true,
        username: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
        pushToken: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async update(id: number, dto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');

    if (dto.dni && dto.dni !== user.dni) {
      const dniExists = await this.prisma.user.findUnique({ where: { dni: dto.dni } });
      if (dniExists) throw new ConflictException('DNI already exists');
    }
    if (dto.phone && dto.phone !== user.phone) {
      const phoneExists = await this.prisma.user.findUnique({ where: { phone: dto.phone } });
      if (phoneExists) throw new ConflictException('Phone already exists');
    }

    const updateData: any = { ...dto };
    if (dto.password) updateData.password = await bcrypt.hash(dto.password, 10);

    const updated = await this.prisma.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        firstName: true,
        lastName: true,
        phone: true,
        dni: true,
        role: true,
        totalPoints: true,
        currentLevel: true,
        district: true,
        username: true,
        avatarUrl: true,
        createdAt: true,
        updatedAt: true,
        deletedAt: true,
        pushToken: true,
      },
    });
    return updated;
  }

  async remove(id: number): Promise<boolean> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    await this.prisma.user.delete({ where: { id } });
    return true;
  }
}