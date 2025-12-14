import { Module } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { FCMProvider } from './fcm.provider';

@Module({
  providers: [
    NotificationsService,
    PrismaService,
    FCMProvider,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}