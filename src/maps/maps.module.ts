import { Module } from '@nestjs/common';
import { MapsController } from './maps.controller';
import { MapsService } from './maps.service';
import { PrismaService } from '../prisma/prisma.service';
import { ReportsModule } from '../reports/reports.module';

@Module({
  imports: [ReportsModule],
  providers: [MapsService, PrismaService],
  exports: [MapsService],
  controllers: [MapsController],
})
export class MapsModule {}