import { Module } from '@nestjs/common';
import { TipsController } from './tips.controller';
import { TipsService } from './tips.service';
import { PrismaService } from '../prisma/prisma.service';
import { ImagesService } from '../images/images.service';
import { ImagesModule } from '../images/images.module'; 

@Module({
  imports: [ImagesModule], 
  controllers: [TipsController],
  providers: [TipsService, PrismaService, ImagesService],
  exports: [TipsService],
})
export class TipsModule {}