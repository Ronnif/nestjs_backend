import { 
  Controller, Get, Param, ParseIntPipe, UseGuards 
} from '@nestjs/common';
import { PointsService } from './points.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser } from '../common/decorators';

@UseGuards(JwtAuthGuard)
@Controller('points')
export class PointsController {
  constructor(private readonly pointsService: PointsService) {}

  // Consulta de historial y total de puntos del usuario autenticado
  @Get()
  async getUserPoints(@GetUser('id') userId: number) {
    return {
      totalPoints: await this.pointsService.getTotalPoints(userId),
      transactions: await this.pointsService.findAllByUser(userId),
    };
  }

  // Consulta de una transacción específica
  @Get(':id')
  async getTransaction(@Param('id', ParseIntPipe) id: number) {
    return this.pointsService.findOne(id);
  }
}