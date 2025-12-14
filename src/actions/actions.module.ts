import { Module } from '@nestjs/common';
import { ActionsService } from './actions.service';
import { ActionsController } from './actions.controller';
import { PointsModule } from '../points/points.module';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { ImagesService } from '../images/images.service';
import { ImagesModule } from '../images/images.module';

@Module({
  imports: [PointsModule, ImagesModule],
  controllers: [ActionsController],
  providers: [ActionsService, PrismaService, RealtimeGateway, ImagesService],
  exports: [ActionsService],
})
export class ActionsModule {}