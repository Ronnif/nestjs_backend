import { Controller, Get, Post, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard'; // ajusta a tu ruta real
import { RolesGuard } from '../common/guards/roles.guard';     // ajusta a tu ruta real
import { Roles, GetUser } from '../common/decorators';          // ajusta a tu ruta real

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  // Usuario: listar mis notificaciones
  @Get('my')
  getMine(@GetUser('id') userId: number) {
    return this.notificationsService.findByUser(userId);
  }

  // Usuario: listar mis notificaciones paginadas
  @Get('my/paged')
  getMinePaged(
    @GetUser('id') userId: number,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ) {
    return this.notificationsService.findByUserPaged(userId, Number(page), Number(limit));
  }

  // Usuario: marcar todas como leídas
  @Post('read/all')
  markAll(@GetUser('id') userId: number) {
    return this.notificationsService.markAllAsRead(userId);
  }

  // Admin: listar todas las notificaciones del sistema
  @Roles('admin')
  @Get()
  findAllAdmin() {
    return this.notificationsService.findAll();
  }

  // Admin: consultar notificaciones de un usuario específico
  @Roles('admin')
  @Get('user/:userId')
  findByUserAdmin(@Param('userId', ParseIntPipe) userId: number) {
    return this.notificationsService.findByUser(userId);
  }

  // Admin: consultar notificaciones de un usuario con paginación
  @Roles('admin')
  @Get('user/:userId/paged')
  findByUserPagedAdmin(
    @Param('userId', ParseIntPipe) userId: number,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
  ) {
    return this.notificationsService.findByUserPaged(userId, Number(page), Number(limit));
  }
}