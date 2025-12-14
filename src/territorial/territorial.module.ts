import { Module } from '@nestjs/common';
import { TerritorialService } from './territorial.service';
import { TerritorialController } from './territorial.controller';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  providers: [TerritorialService, PrismaService],
  controllers: [TerritorialController],
})
export class TerritorialModule {}