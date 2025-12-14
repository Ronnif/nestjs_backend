import { Module } from '@nestjs/common';
import { RankingsController } from './rankings.controller';
import { RankingsService } from './rankings.service';
import { PointsModule } from '../points/points.module';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway'; // corrige la ruta si es necesario
import { NotificationsModule } from '../notifications/notifications.module'; // <-- agrega esto

@Module({
  imports: [PointsModule, NotificationsModule], // <-- agrega aquí
  controllers: [RankingsController],
  providers: [RankingsService, PrismaService, RealtimeGateway],
  exports: [RankingsService]
})
export class RankingsModule {}