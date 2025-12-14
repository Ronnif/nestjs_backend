import { Controller, Post, Get, Patch, Delete, Param, Body, ParseIntPipe, Query, UseGuards, UseInterceptors, UploadedFile } from '@nestjs/common';
import { TipsService } from './tips.service';
import { CreateTipDto } from './dto/create-tip.dto';
import { UpdateTipDto } from './dto/update-tip.dto';
import { ListTipsQuery } from './dto/list-tips.query';
import { ApiTags, ApiQuery, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { GetUser } from '../common/decorators/get-user.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { ImagesService } from '../images/images.service';

@ApiTags('Tips - Consejos Ambientales')
@Controller('tips')
export class TipsController {
  constructor(
    private readonly tipsService: TipsService,
    private readonly imagesService: ImagesService
  ) {}

  @Post()
  @ApiOperation({ summary: 'Crear un nuevo tip con imagen (solo entidad)' })
  @ApiResponse({ status: 201, description: 'Tip creado exitosamente' })
  @ApiResponse({ status: 403, description: 'Sin permisos' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('entity')
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('file'))
  async create(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateTipDto,
    @GetUser() user: any
  ) {
    if (file) {
      const result = await this.imagesService.uploadSingleImage(file, 'tips');
      dto.imageUrl = result.url;
    }
    return this.tipsService.create(dto, user.id);
  }

  @Get()
  @ApiOperation({ summary: 'Listar todos los tips' })
  @ApiQuery({ name: 'page', required: false, type: 'number', example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: 'number', example: 10 })
  @ApiQuery({ name: 'search', required: false, type: 'string' })
  @ApiResponse({ status: 200, description: 'Lista de tips' })
  findAll(@Query() query: ListTipsQuery) {
    return this.tipsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un tip por ID' })
  @ApiResponse({ status: 200, description: 'Tip encontrado' })
  @ApiResponse({ status: 404, description: 'Tip no encontrado' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.tipsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un tip con imagen opcional (solo entidad)' })
  @ApiResponse({ status: 200, description: 'Tip actualizado exitosamente' })
  @ApiResponse({ status: 403, description: 'Sin permisos' })
  @ApiResponse({ status: 404, description: 'Tip no encontrado' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('entity')
  @ApiBearerAuth()
  @UseInterceptors(FileInterceptor('file'))
  async update(
    @Param('id', ParseIntPipe) id: number,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UpdateTipDto,
    @GetUser() user: any
  ) {
    if (file) {
      const result = await this.imagesService.uploadSingleImage(file, 'tips');
      dto.imageUrl = result.url;
    }
    return this.tipsService.update(id, dto, user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un tip (solo entidad)' })
  @ApiResponse({ status: 200, description: 'Tip eliminado exitosamente' })
  @ApiResponse({ status: 403, description: 'Sin permisos' })
  @ApiResponse({ status: 404, description: 'Tip no encontrado' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('entity')
  @ApiBearerAuth()
  remove(@Param('id', ParseIntPipe) id: number, @GetUser() user: any) {
    return this.tipsService.remove(id, user.id);
  }
}