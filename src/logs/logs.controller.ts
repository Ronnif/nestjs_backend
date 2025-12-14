import { Controller, Post, Get, Patch, Delete, Param, Body, Query } from '@nestjs/common';
import { LogsService } from './logs.service';
import { CreateLogDto } from './dto/create-log.dto';
import { UpdateLogDto } from './dto/update-log.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { ListLogsQuery } from './dto/list-logs.query';
import { ParseObjectIdPipe } from '../common/pipes/parse-objectid.pipe';

@ApiTags('logs')
@Controller('logs')
export class LogsController {
  constructor(private readonly logsService: LogsService) {}

  @Post()
  @ApiOperation({ summary: 'Crear un log' })
  @ApiResponse({ status: 201, description: 'Log creado' })
  create(@Body() dto: CreateLogDto) {
    return this.logsService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Listar logs' })
  @ApiResponse({ status: 200, description: 'Lista de logs' })
  findAll(@Query() query: ListLogsQuery) {
    return this.logsService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener un log por ID' })
  findOne(@Param('id', new ParseObjectIdPipe()) id: string) {
    return this.logsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Actualizar un log' })
  update(@Param('id', new ParseObjectIdPipe()) id: string, @Body() dto: UpdateLogDto) {
    return this.logsService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Eliminar un log' })
  remove(@Param('id', new ParseObjectIdPipe()) id: string) {
    return this.logsService.remove(id);
  }
}