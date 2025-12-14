import { Controller, Post, Get, Patch, Delete, Param, Body, ParseIntPipe } from '@nestjs/common';
import { RewardsService } from './rewards.service';
import { CreateRewardDto } from './dto/create-reward.dto';
import { UpdateRewardDto } from './dto/update-reward.dto';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles, GetUser } from '../common/decorators';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rewards')
export class RewardsController {
  constructor(private readonly rewardsService: RewardsService) {}

  // ADMIN: Crear un nuevo premio (solo para panel de administración)
  @Roles('admin', 'entity')
  @Post()
  create(@Body() dto: CreateRewardDto) {
    return this.rewardsService.create(dto);
  }

  // ADMIN/Entity: Listar todos los premios disponibles
  @Roles('admin', 'entity')
  @Get()
  findAll() {
    return this.rewardsService.findAll();
  }

  // ADMIN/Entidad: Obtener detalles de un premio específico
  @Roles('admin', 'entity')
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.rewardsService.findOne(id);
  }

  // ADMIN: Actualizar un premio (solo para panel de administración)
  @Roles('admin')
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRewardDto) {
    return this.rewardsService.update(id, dto);
  }

  // ADMIN: Eliminar un premio (solo para panel de administración)
  @Roles('admin')
  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.rewardsService.remove(id);
  }

  // USUARIO: Solicitar canje de un premio (crea una solicitud pendiente)
  @Roles('user')
  @Post(':id/redeem')
  requestRedemption(
    @Param('id', ParseIntPipe) rewardId: number,
    @GetUser('id') userId: number,
  ) {
    return this.rewardsService.requestRedemption(rewardId, userId);
  }

  // ENTITY: Aprobar una solicitud de canje (descuenta puntos y marca como aprobado)
  @Roles('entity')
@Post('redemption/:requestId/approve')
approveRedemption(
  @Param('requestId', ParseIntPipe) requestId: number,
) {
  return this.rewardsService.approveRedemption(requestId);
}

  // ENTITY: Rechazar una solicitud de canje (marca como rechazado)
  @Roles('entity')
@Post('redemption/:requestId/reject')
rejectRedemption(
  @Param('requestId', ParseIntPipe) requestId: number,
) {
  return this.rewardsService.rejectRedemption(requestId);
}

  // USUARIO: Ver historial de solicitudes de canje propias
  @Roles('user')
  @Get('redemptions/my')
  getMyRedemptions(@GetUser('id') userId: number) {
    return this.rewardsService.getUserRedemptions(userId);
  }

  // ENTITY: Ver historial de todas las solicitudes de canje (aprobadas, rechazadas, pendientes)
  @Roles('entity')
  @Get('redemptions')
  getAllRedemptions() {
    return this.rewardsService.getAllRedemptions();
  }
}