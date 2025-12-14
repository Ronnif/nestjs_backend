import { Module } from '@nestjs/common';
import { RewardsService } from './rewards.service';
import { RewardsController } from './rewards.controller';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { RealtimeGateway } from '../realtime/realtime.gateway';

@Module({
  imports: [NotificationsModule],
  providers: [
    RewardsService,
    PrismaService,
    RealtimeGateway,
  ],
  controllers: [RewardsController],
  exports: [RewardsService],
})
export class RewardsModule {}