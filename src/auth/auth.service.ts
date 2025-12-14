import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterEntityDto } from './dto/register-entity.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  // Elimina el campo password del usuario
  private sanitizeUser(user: any) {
    const { password, ...safeUser } = user;
    return safeUser;
  }

  // Valida usuario por username o dni
  async validateUser(identifier: string, password: string) {
    const user = await this.prisma.user.findFirst({
      where: {
        OR: [
          { dni: identifier },
          { username: identifier },
        ],
      },
    });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Credenciales inválidas');
    }
    return this.sanitizeUser(user);
  }

  // Login de usuario
  async login(dto: LoginDto) {
  const user = await this.validateUser(dto.identifier, dto.password);
  const payload = { sub: user.id, role: user.role };
  const access_token = this.jwtService.sign(payload);
  const decoded: any = this.jwtService.decode(access_token);
  return {
    access_token,
    expiry: decoded.exp, // <-- agrega esto
    user,
  };
}

  // Registro de usuario normal
  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findFirst({
      where: {
        OR: [
          { dni: dto.dni },
          { username: dto.username },
        ],
      },
    });
    if (exists) throw new ConflictException('El DNI o username ya está registrado');
    const hashed = await bcrypt.hash(dto.password, 10);
    const role = (dto.role as UserRole) ?? UserRole.user;
    const user = await this.prisma.user.create({
      data: {
        firstName: dto.firstName ?? '',
        lastName: dto.lastName ?? '',
        phone: dto.phone ?? '',
        dni: dto.dni ?? '',
        username: dto.username,
        password: hashed,
        role,
      },
    });
    const safeUser = this.sanitizeUser(user);
    const payload = { sub: user.id, role: user.role };
    const access_token = this.jwtService.sign(payload);
    const decoded: any = this.jwtService.decode(access_token);
  return {
    access_token,
    expiry: decoded.exp, // <-- agrega esto
    user: safeUser,
  };
}

  // Registro de trabajador de entidad (municipalidad)
   async registerEntity(dto: RegisterEntityDto) {
    // Verifica si ya existe una entidad registrada
    const entityExists = await this.prisma.user.findFirst({
      where: { role: UserRole.entity },
    });
    if (entityExists) {
      throw new ConflictException('Ya existe una entidad registrada en la plataforma.');
    }

    const exists = await this.prisma.user.findFirst({
      where: {
        OR: [
          { dni: dto.dni },
          { username: dto.username },
        ],
      },
    });
    if (exists) throw new ConflictException('El DNI o username ya está registrado');
    const hashed = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        firstName: dto.firstName ?? '',
        lastName: dto.lastName ?? '',
        phone: dto.phone ?? '',
        dni: dto.dni ?? '',
        username: dto.username,
        password: hashed,
        role: UserRole.entity,
        entityName: dto.entityName,
      },
    });
    const safeUser = this.sanitizeUser(user);
    const payload = { sub: user.id, role: user.role };
    const access_token = this.jwtService.sign(payload);
    const decoded: any = this.jwtService.decode(access_token);
  return {
    access_token,
    expiry: decoded.exp, // <-- agrega esto
    user: safeUser,
  };
}

  // Buscar usuario por ID
  async findUserById(id: number) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) return null;
    return this.sanitizeUser(user);
  }
}