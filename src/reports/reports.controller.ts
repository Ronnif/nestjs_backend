import { 
  Controller, Post, Get, Patch, Delete, Param, Body, Query, ParseIntPipe, 
  UseGuards, UseInterceptors, UploadedFile, UploadedFiles
} from '@nestjs/common';
import { 
  ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, 
  ApiParam, ApiQuery
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles, GetUser, JwtUser } from '../common/decorators';
import { ReportsService } from './reports.service';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { ResolveReportDto } from './dto/resolve-report.dto';
import { ListReportsQuery } from './dto/list-reports.query';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ImagesService } from '../images/images.service';

@ApiTags('Reports - Reportes de Incidentes')
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ReportsController {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly imagesService: ImagesService
  ) {}

  // Solo usuarios pueden crear reportes
@Roles('user')
@Post()
@UseInterceptors(FilesInterceptor('files', 3)) // 'files' es la clave en form-data
@ApiOperation({ summary: 'Crear un nuevo reporte de incidente ambiental con archivos adjuntos' })
@ApiResponse({ status: 201, description: 'Reporte creado exitosamente' })
@ApiResponse({ status: 400, description: 'Datos inválidos' })
async create(
  @UploadedFiles() files: Express.Multer.File[],
  @Body() dto: CreateReportDto, 
  @GetUser() user: JwtUser
) {
  // Procesa los archivos con ImagesService
  const imageUrls: string[] = [];
  const videoUrls: string[] = [];

  try {
    for (const file of files) {
      if (file.mimetype.startsWith('image/')) {
        const result = await this.imagesService.uploadSingleImage(file);
        imageUrls.push(result.url);
      } else if (file.mimetype.startsWith('video/')) {
        // Usa el mismo método si soporta videos
        const result = await this.imagesService.uploadSingleVideo(file);
        videoUrls.push(result.url);
      }
    }

    dto.imageUrls = imageUrls;
    dto.videoUrls = videoUrls;

    return this.reportsService.create(dto, user.id);
  } catch (error) {
    console.error('Error en ReportsController.create:', error);
    throw error;
  }
}

  // Ambos pueden ver reportes
  @Roles('user', 'entity')
  @Get()
  @ApiOperation({ summary: 'Listar reportes con filtros avanzados y paginación' })
  @ApiResponse({ status: 200, description: 'Lista de reportes obtenida' })
  async findAll(@Query() query: ListReportsQuery) {
    return this.reportsService.findAll(query);
  }

  // Ambos pueden ver estadísticas
  @Roles('user', 'entity')
  @Get('stats')
  @ApiOperation({ summary: 'Obtener estadísticas generales de reportes' })
  @ApiResponse({ status: 200, description: 'Estadísticas obtenidas' })
  async getStats() {
    return this.reportsService.getStats();
  }

  // Ambos pueden ver un reporte específico
  @Roles('user', 'entity')
  @Get(':id')
  @ApiOperation({ summary: 'Obtener un reporte específico' })
  @ApiParam({ name: 'id', description: 'ID del reporte' })
  @ApiQuery({ name: 'incrementViews', description: 'Incrementar contador de vistas', required: false })
  @ApiResponse({ status: 200, description: 'Reporte encontrado' })
  @ApiResponse({ status: 404, description: 'Reporte no encontrado' })
  async findOne(
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.reportsService.findOne(id);
  }

  // Solo usuarios pueden actualizar reportes
  @Roles('user')
  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un reporte existente' })
  @ApiParam({ name: 'id', description: 'ID del reporte' })
  @ApiResponse({ status: 200, description: 'Reporte actualizado' })
  @ApiResponse({ status: 403, description: 'Sin permisos para editar' })
  @ApiResponse({ status: 404, description: 'Reporte no encontrado' })
  async update(
    @Param('id', ParseIntPipe) id: number, 
    @Body() dto: UpdateReportDto,
    @GetUser() user: JwtUser
  ) {
    return this.reportsService.update(id, dto, user.id);
  }
// ambos  pueden resolver reportes
  @Roles('user', 'entity')
@Post(':id/resolve')
@UseInterceptors(FilesInterceptor('files', 3)) // Hasta 3 archivos
@ApiOperation({ summary: 'Resolver reporte con evidencia' })
@ApiParam({ name: 'id', description: 'ID del reporte a resolver' })
@ApiResponse({ status: 200, description: 'Reporte marcado como resuelto' })
@ApiResponse({ status: 400, description: 'El reporte ya está resuelto' })
async resolveReport(
  @Param('id', ParseIntPipe) id: number,
  @UploadedFiles() files: Express.Multer.File[],
  @Body() dto: ResolveReportDto,
  @GetUser() user: JwtUser
) {
  const resolutionImages: string[] = [];
const resolutionVideos: string[] = [];

for (const file of files) {
  if (file.mimetype.startsWith('image/')) {
    const result = await this.imagesService.uploadSingleImage(file, 'resolutions');
    resolutionImages.push(result.url);
  } else if (file.mimetype.startsWith('video/')) {
    const result = await this.imagesService.uploadSingleVideo(file, 'resolutions');
    resolutionVideos.push(result.url);
  }
}
dto.resolutionImages = resolutionImages;
dto.resolutionVideos = resolutionVideos;
  return this.reportsService.resolveReport(id, dto, user.id, user.role ?? 'user');
}

  // Ambos pueden dar like (puedes ajustar la lógica si lo deseas)
  @Roles('user', 'entity')
  @Post(':id/like')
  @ApiOperation({ summary: 'Dar like a un reporte' })
  @ApiParam({ name: 'id', description: 'ID del reporte' })
  async likeReport(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: JwtUser
  ) {
    // TODO: Implementar sistema de likes con userId
    return { 
      message: 'Like agregado (pendiente implementación)', 
      userId: user.id,
      reportId: id 
    };
  }

  // Solo usuarios pueden eliminar reportes
  @Roles('user')
  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un reporte' })
  @ApiParam({ name: 'id', description: 'ID del reporte' })
  @ApiResponse({ status: 200, description: 'Reporte eliminado' })
  @ApiResponse({ status: 403, description: 'Sin permisos para eliminar' })
  async remove(
    @Param('id', ParseIntPipe) id: number, 
    @GetUser() user: JwtUser
  ) {
    await this.reportsService.remove(id, user.id);
    return { message: 'Reporte eliminado exitosamente' };
  }

  // Solo usuarios pueden ver sus propios reportes
  @Roles('user')
  @Get('my-reports')
  @ApiOperation({ summary: 'Obtener mis reportes' })
  async getMyReports(
    @GetUser('id') userId: number,
    @Query() query: ListReportsQuery
  ) {
    return this.reportsService.findAll({ ...query, userId });
  }
 
  // Ambos pueden verificar la resolución
  @Roles('user', 'entity')
@Post(':id/verify')
@ApiOperation({ summary: 'Confirmar o rechazar la resolución de un reporte' })
@ApiParam({ name: 'id', description: 'ID del reporte a verificar' })
@ApiResponse({ status: 200, description: 'Voto registrado' })
async verifyResolution(
  @Param('id', ParseIntPipe) id: number,
  @Body('vote') vote: boolean,
  @GetUser() user: JwtUser
) {
  return this.reportsService.verifyResolution(id, user.id, vote);
}
}