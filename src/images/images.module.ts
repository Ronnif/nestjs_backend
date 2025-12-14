import { Module } from '@nestjs/common';
import { ImagesController } from './images.controller';
import { ImagesService } from './images.service';
import { AzureBlobProvider } from './azure/azure-blob.provider';
import { ImageCompressionService } from './services/image-compression.service';
import { ConfigModule } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  imports: [
    ConfigModule,
  ],
  controllers: [ImagesController],
  providers: [
    ImagesService, 
    AzureBlobProvider,
    ImageCompressionService,
    PrismaService,
  ],
  exports: [ImagesService, ImageCompressionService, AzureBlobProvider],
})
export class ImagesModule {}