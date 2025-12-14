import { Controller, Get, Post, Body, Param, Patch, Delete, UseInterceptors, UploadedFiles } from '@nestjs/common';
import { ActionsService } from './actions.service';
import { CreateActionDto } from './dto/create-action.dto';
import { UpdateActionDto } from './dto/update-action.dto';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ImagesService } from '../images/images.service';

@Controller('actions')
export class ActionsController {
  constructor(
    private readonly actionsService: ActionsService,
    private readonly imagesService: ImagesService // Inyecta ImagesService
  ) {}

  @Post()
  @UseInterceptors(FilesInterceptor('files', 3)) // Hasta 3 archivos
  async create(
    @UploadedFiles() files: Express.Multer.File[],
    @Body() createActionDto: CreateActionDto
  ) {
    const imageUrls: string[] = [];
    const videoUrls: string[] = [];

    for (const file of files) {
      if (file.mimetype.startsWith('image/')) {
        const result = await this.imagesService.uploadSingleImage(file, 'actions');
        imageUrls.push(result.url);
      } else if (file.mimetype.startsWith('video/')) {
        const result = await this.imagesService.uploadSingleVideo(file, 'actions');
        videoUrls.push(result.url);
      }
    }

    createActionDto.imageUrls = imageUrls;
    createActionDto.videoUrls = videoUrls;

    createActionDto.userId = Number(createActionDto.userId);
    return this.actionsService.create(createActionDto);
  }

  @Get()
  findAll() {
    return this.actionsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.actionsService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateActionDto: UpdateActionDto) {
    return this.actionsService.update(+id, updateActionDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.actionsService.remove(+id);
  }
}