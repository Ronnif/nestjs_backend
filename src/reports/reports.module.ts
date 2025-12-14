import { Module } from '@nestjs/common';
import { ReportsService } from './reports.service';
import { ReportsController } from './reports.controller';
import { PrismaService } from '../prisma/prisma.service';
import { RankingsService } from '../rankings/rankings.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { NotificationsModule } from '../notifications/notifications.module';
import { RankingsModule } from '../rankings/rankings.module';
import { PointsModule } from '../points/points.module';
import { ImagesService } from '../images/images.service';
import { ImagesModule } from '../images/images.module';

@Module({
  imports: [
    NotificationsModule,
    RankingsModule,
    PointsModule,
    ImagesModule,
  ],
  providers: [
    ReportsService,
    PrismaService,
    RealtimeGateway,
    RankingsService,
    ImagesService,
  ],
  controllers: [ReportsController],
  exports: [ReportsService],
})
export class ReportsModule {}