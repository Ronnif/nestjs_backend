import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { ResolveReportDto } from './dto/resolve-report.dto';
import { ListReportsQuery } from './dto/list-reports.query';
import { RankingsService } from '../rankings/rankings.service';
import { IncidentType, IncidentPriority, IncidentStatus } from '@prisma/client';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly rankingsService: RankingsService,
    private readonly realtimeGateway: RealtimeGateway,
    private readonly notificationsService: NotificationsService,
  ) {}

  // CREAR REPORTE CON AUTO-PRIORIDAD
  async create(dto: CreateReportDto, currentUserId?: number) {
    if (!currentUserId) {
    throw new BadRequestException('Usuario no autenticado');
  }

  // Busca la subdivisión (sector) por ubicación
  const subdivisions = await this.prisma.subdivision.findMany({
    include: { district: true }
  });

  const point = [dto.longitude, dto.latitude];
  let subdivisionId: number | null = null;

  for (const subdivision of subdivisions) {
    const polygon = this.parsePolygon(subdivision.polygon);
    if (polygon && booleanPointInPolygon(point, polygon)) {
      subdivisionId = subdivision.id;
      break;
    }
  }

  const priority = dto.priority || this.calculateAutoPriority(dto.type);

  // Genera el título automáticamente si no se envía
  const autoTitle = `${dto.type} en ${dto.location ?? 'ubicación desconocida'} - ${new Date().toLocaleDateString()}`;
  const data: any = {
    title: dto.title ?? autoTitle,
    description: dto.description ?? '',
    type: dto.type as IncidentType,
    priority: priority as IncidentPriority,
    location: dto.location ?? '',
    latitude: dto.latitude as any,
    longitude: dto.longitude as any,
    imageUrls: dto.imageUrls ?? [],
    videoUrls: dto.videoUrls ?? [],
    subdivisionId: subdivisionId ?? undefined,
    userId: currentUserId,
  };

  const report = await this.prisma.incidentReport.create({
    data,
    select: { id: true, userId: true, priority: true, imageUrls: true, description: true },
  });

  await this.handlePostCreation(report);
  this.realtimeGateway.emitIncidentUpdate(report);

  // Notificar al usuario
  if (report.userId) {
    await this.notificationsService.create({
      userId: report.userId,
      title: 'Reporte creado',
      message: `Tu reporte fue registrado correctamente.`,
      type: 'report',
    });
  }

  return this.findOne(report.id);
}

  // LISTAR CON FILTROS AVANZADOS
  async findAll(query: ListReportsQuery) {
    const where: any = {};

    if (query.status) where.status = query.status;
    if (query.priority) where.priority = query.priority;
    if (query.type) where.type = query.type;
    if (query.userId) where.userId = query.userId;
    if (query.subdivisionId) where.subdivisionId = query.subdivisionId;
    if (query.districtId) where.districtId = query.districtId;
    if (query.dateFrom || query.dateTo) {
      where.createdAt = {};
      if (query.dateFrom) where.createdAt.gte = new Date(query.dateFrom);
      if (query.dateTo) where.createdAt.lte = new Date(query.dateTo);
    }

    const sortBy = query.sortBy || 'createdAt';
    const sortOrder = query.sortOrder === 'asc' ? 'asc' : 'desc';
    const limit = Math.min(query.limit || 10, 100);
    const page = query.page || 1;
    const skip = (page - 1) * limit;

    const [reports, total] = await Promise.all([
  this.prisma.incidentReport.findMany({
    where,
    orderBy: { [sortBy]: sortOrder },
    skip,
    take: limit,
    include: {
      user: { select: { username: true } },
      subdivision: true,
      resolvedBy: { select: { username: true } },
      incidentResolutionVotes: {
        include: { user: { select: { username: true } } }
      }
    },
  }),
  this.prisma.incidentReport.count({ where }),
]);
    const pages = Math.ceil(total / limit);

  return { reports, total, pages };
}

  // ACTUALIZAR CON VALIDACIONES
  async update(id: number, dto: UpdateReportDto, currentUserId?: number) {
    const report = await this.findOne(id);

    // VALIDAR PERMISOS (solo owner o admin puede editar)
    if (currentUserId && report.userId !== currentUserId) {
      throw new ForbiddenException('No tienes permisos para editar este reporte');
    }

    const updateData: any = {};
    if (dto.title !== undefined) updateData.title = dto.title;
    if (dto.description !== undefined) updateData.description = dto.description;
    if (dto.priority !== undefined) updateData.priority = dto.priority;
    if (dto.status !== undefined) updateData.status = dto.status;
    if (dto.resolvedAt !== undefined) {
      updateData.resolvedAt = dto.resolvedAt ? new Date(dto.resolvedAt) : null;
    }
    if (dto.resolvedByUserId !== undefined) updateData.resolvedByUserId = dto.resolvedByUserId;
    if (dto.resolutionImages !== undefined) updateData.resolutionImages = dto.resolutionImages;
    if (dto.resolutionNotes !== undefined) updateData.resolutionNotes = dto.resolutionNotes;
    if (dto.videoUrls !== undefined) updateData.videoUrls = dto.videoUrls;

    // Manejar resolución
    if (dto.status === IncidentStatus.resuelto && report.status !== IncidentStatus.resuelto) {
      updateData.resolvedAt = new Date();
      updateData.resolvedByUserId = currentUserId;
      if (currentUserId) {
        try {
          await this.rankingsService.awardPoints(currentUserId, 'RESOLVE_REPORT');
          if (report.priority === IncidentPriority.alta || report.priority === 'critica') {
            await this.rankingsService.awardPoints(currentUserId, 'RESOLVE_REPORT', 25);
          }
        } catch (error) {
          console.error('❌ Error otorgando puntos por resolución:', error);
        }
      }
    }

    await this.prisma.incidentReport.update({
      where: { id },
      data: updateData,
    });
    return this.findOne(id);
  }

  // RESOLVER REPORTE CON EVIDENCIA
  async resolveReport(id: number, dto: ResolveReportDto, userId: number, role: string) {
    const report = await this.findOne(id);
    
    if (report.userId === userId) {
    throw new ForbiddenException('No puedes resolver tu propio reporte');
  }

    if (report.status === IncidentStatus.resuelto) {
      throw new BadRequestException('El reporte ya está resuelto');
    }

    // Validar que se envíe al menos una imagen como evidencia
    if (
  (!dto.resolutionImages || dto.resolutionImages.length === 0) &&
  (!dto.resolutionVideos || dto.resolutionVideos.length === 0)
) {
  throw new BadRequestException('Debes adjuntar al menos una imagen o un video como evidencia para resolver el reporte.');
}
    const newStatus = role === 'entity' ? IncidentStatus.resuelto : IncidentStatus.pendiente_verificacion;

    await this.prisma.incidentReport.update({
      where: { id },
      data: {
        status: newStatus,
        resolvedByUserId: userId,
        resolvedAt: new Date(),
        resolutionImages: dto.resolutionImages || [],
        resolutionVideos: dto.resolutionVideos || [],
        resolutionNotes: dto.resolutionNotes,
        resolutionLocation: dto.resolutionLocation, // asegúrate que existe en el modelo y DTO
      },
    });

    const resolvedReport = await this.findOne(id);
    this.realtimeGateway.emitIncidentUpdate(resolvedReport);

  // Notificaciones según el rol
  // Notificaciones según el rol
  if (role === 'entity') {
    // Si es entidad, notificar que se resolvió directamente
    await this.notificationsService.create({
      userId,
      title: 'Reporte resuelto',
      message: `Has marcado el reporte #${id} como resuelto.`,
      type: 'report',
    });
    
    // Notificar al creador del reporte
    if (report.userId) {
      await this.notificationsService.create({
        userId: report.userId,
        title: 'Tu reporte fue resuelto',
        message: `El reporte #${id} que creaste ha sido resuelto por la entidad.`,
        type: 'report',
      });
    }
  } else {
    // Si es usuario, notificar que está en verificación
    await this.notificationsService.create({
      userId,
      title: 'Reporte en verificación',
      message: `Has marcado el reporte #${id} como resuelto. Espera la verificación de otros usuarios o la entidad.`,
      type: 'report',
    });
  }

  return resolvedReport;
}

  // ELIMINAR CON VALIDACIONES
  async remove(id: number, currentUserId?: number): Promise<void> {
    const report = await this.findOne(id);

    if (currentUserId && report.userId !== currentUserId) {
      throw new ForbiddenException('No tienes permisos para eliminar este reporte');
    }

    await this.prisma.incidentReport.delete({ where: { id } });
  }

  // MÉTODOS PARA MAPAS (simplificados)
  async getReportsForMap(filters: any, limit: number = 1000) {
    const where: any = {};
    if (filters.bounds) {
      // Implementa filtro en JS después de obtener los datos si lo necesitas
    }
    if (filters.incidentTypes) where.type = { in: filters.incidentTypes };
    if (filters.statuses) where.status = { in: filters.statuses };
    if (filters.priorities) where.priority = { in: filters.priorities };

    return this.prisma.incidentReport.findMany({
      where,
      take: limit,
      select: {
        id: true,
        title: true,
        type: true,
        priority: true,
        status: true,
        latitude: true,
        longitude: true,
        createdAt: true,
        imageUrls: true,
      },
    });
  }

  // HEATMAP DATA (conversión safe de Decimal->number)
  async getHeatmapData(filters: any) {
    const reports = await this.getReportsForMap(filters, 1000);
    return reports.map((r: { latitude: unknown; longitude: unknown; priority: string }) => ({
      latitude: this.toNumber(r.latitude),
      longitude: this.toNumber(r.longitude),
      weight: this.getPriorityWeight(r.priority),
    }));
  }

  // CLUSTERING DATA (conversión safe de Decimal->number)
  async getClustersData(filters: any) {
    const { zoom = 10 } = filters;
    const precision = this.getClusterPrecision(zoom);
    const reports = await this.getReportsForMap(filters, 1000);

    const clusters: Record<string, any> = {};
    for (const r of reports as Array<{ latitude: unknown; longitude: unknown; type: string; priority: string }>) {
      const clusterLat = Number(this.toNumber(r.latitude).toFixed(precision));
      const clusterLng = Number(this.toNumber(r.longitude).toFixed(precision));
      const key = `${clusterLat},${clusterLng},${r.type},${r.priority}`;
      if (!clusters[key]) {
        clusters[key] = { clusterLat, clusterLng, count: 0, type: r.type, priority: r.priority };
      }
      clusters[key].count += 1;
    }
    return Object.values(clusters);
  }

  // ESTADÍSTICAS GENERALES
  async getStats() {
    const total = await this.prisma.incidentReport.count();
    const pending = await this.prisma.incidentReport.count({ where: { status: IncidentStatus.pendiente } });
    const resolved = await this.prisma.incidentReport.count({ where: { status: IncidentStatus.resuelto } });

    const allReports = await this.prisma.incidentReport.findMany({
      select: { priority: true, type: true },
    });
    const byPriority: Record<string, number> = {};
    const byType: Record<string, number> = {};

    for (const r of allReports as Array<{ priority: string; type: string }>) {
      byPriority[r.priority] = (byPriority[r.priority] || 0) + 1;
      byType[r.type] = (byType[r.type] || 0) + 1;
    }

    return {
      total,
      pending,
      resolved,
      resolutionRate: total > 0 ? ((resolved / total) * 100).toFixed(2) : '0.00',
      byPriority,
      byType,
    };
  }

  // HELPER METHODS
  private calculateAutoPriority(incidentType: string): string {
    const priorityMap: Record<string, string> = {
  'desborde_de_desague': 'alta',
  'fuga_de_agua_potable': 'alta',
  'animales_en_estado_critico': 'critica',
  'presencia_de_plagas': 'media',
  'monticulo_de_residuos': 'media',
  'desmonte': 'media',
  'autos_abandonados': 'baja',
  'areas_verdes_descuidadas': 'baja',
  'parques_sucios': 'baja',
};
    return priorityMap[incidentType] || 'media';
  }

  private getPriorityWeight(priority: string): number {
    const weights: Record<string, number> = {
      baja: 1,
      media: 2,
      alta: 3,
      critica: 4,
    };
    return weights[priority] || 2;
  }

  private getClusterPrecision(zoom: number): number {
    if (zoom <= 8) return 1;
    if (zoom <= 12) return 2;
    if (zoom <= 15) return 3;
    return 4;
  }

  private async handlePostCreation(report: any) {
    if (report.userId) {
      try {
        await this.rankingsService.awardPoints(report.userId, 'CREATE_REPORT');
        if (report.priority === IncidentPriority.alta || report.priority === 'critica') {
          await this.rankingsService.awardPoints(report.userId, 'CREATE_REPORT', 5);
        }
        if (report.imageUrls && report.imageUrls.length > 0) {
          await this.rankingsService.awardPoints(report.userId, 'UPLOAD_PHOTO', report.imageUrls.length * 2);
        }
        if (report.description && report.description.length > 100) {
          await this.rankingsService.awardPoints(report.userId, 'ADD_DESCRIPTION');
        }
      } catch (error) {
        console.error('❌ Error otorgando puntos:', error);
      }
    }
  }

  async findOne(id: number) {
  const report = await this.prisma.incidentReport.findUnique({
    where: { id },
    include: {
      user: { select: { username: true } },
      subdivision: true,
      resolvedBy: { select: { username: true } },
      incidentResolutionVotes: {
        include: { user: { select: { username: true } } }
      }
    },
  });
  if (!report) throw new NotFoundException('Reporte no encontrado');
  return report;
}

  // Helper para convertir Decimal/strings/otros a number sin depender de tipos de Prisma
  private toNumber(value: unknown): number {
    if (typeof value === 'number') return value;
    if (value && typeof (value as any).toNumber === 'function') {
      return (value as any).toNumber();
    }
    const n = Number((value as any)?.value ?? value as any);
    return Number.isNaN(n) ? 0 : n;
  }

  // Helper para polígono
  private parsePolygon(polygon: any): any {
    if (!polygon) return null;
    if (typeof polygon === 'string') {
      try {
        return JSON.parse(polygon);
      } catch {
        return null;
      }
    }
    return polygon;
  }

  // VERIFICACIÓN DE RESOLUCIÓN POR VOTOS
async verifyResolution(id: number, userId: number, vote: boolean) {
  // Verificar que el reporte existe y está en estado pendiente_verificacion
  const report = await this.findOne(id);
  
  if (report.status !== IncidentStatus.pendiente_verificacion) {
    throw new BadRequestException('Este reporte no está en verificación');
  }

  // Verificar que el usuario no haya votado antes
  const existingVote = await this.prisma.incidentResolutionVote.findFirst({
    where: {
      incidentId: id,
      userId: userId,
    },
  });

  if (existingVote) {
    throw new BadRequestException('Ya has votado en este reporte');
  }

  // Registrar el voto actual
  await this.prisma.incidentResolutionVote.create({
    data: {
      incidentId: id,
      userId: userId,
      vote: vote,
    },
  });

  // Obtener todos los votos (incluyendo el nuevo)
  const votes = await this.prisma.incidentResolutionVote.findMany({
    where: { incidentId: id },
    include: { user: true },
  });

  const confirms = votes.filter((v) => v.vote === true).length;
  const rejects = votes.filter((v) => v.vote === false).length;

  // Verificar si hay confirmación de entidad
  const hasEntityConfirmation = votes.some(
    (v) => v.vote === true && v.user.role === 'entity'
  );

  // Si hay confirmación de entidad o 3 confirmaciones de usuarios
  if (hasEntityConfirmation || confirms >= 3) {
    await this.prisma.incidentReport.update({
      where: { id },
      data: { status: IncidentStatus.resuelto },
    });

    // OTORGAR PUNTOS AL USUARIO QUE RESOLVIÓ
    if (report.resolvedByUserId) {
      try {
        await this.rankingsService.awardPoints(report.resolvedByUserId, 'RESOLVE_REPORT');
        
        if (report.priority === IncidentPriority.alta || report.priority === 'critica') {
          await this.rankingsService.awardPoints(report.resolvedByUserId, 'RESOLVE_REPORT', 25);
        }

        // Notificar al usuario que ganó puntos
        await this.notificationsService.create({
          userId: report.resolvedByUserId,
          title: '¡Puntos ganados!',
          message: `Has recibido puntos por resolver el reporte #${id}`,
          type: 'reward',
        });
      } catch (error) {
        console.error('❌ Error otorgando puntos por resolución verificada:', error);
      }
    }

    const updatedReport = await this.findOne(id);
    this.realtimeGateway.emitIncidentUpdate(updatedReport);

    // Notificar a todos los usuarios
    try {
      const users = await this.prisma.user.findMany({
        select: { id: true },
      });

      await Promise.all(
        users.map((user) =>
          this.notificationsService.create({
            userId: user.id,
            title: 'Verificación de reporte',
            message: `El reporte #${id} fue verificado y resuelto`,
            type: 'report',
          })
        )
      );
    } catch (error) {
      console.error('Error enviando notificaciones de verificación:', error);
    }

    return { message: 'Reporte verificado y marcado como resuelto', status: 'resuelto' };
  } 
  
  // Si hay 2 rechazos, volver a pendiente
  else if (rejects >= 2) {
    await this.prisma.incidentReport.update({
      where: { id },
      data: { status: IncidentStatus.pendiente },
    });

    const updatedReport = await this.findOne(id);
    this.realtimeGateway.emitIncidentUpdate(updatedReport);

    return { message: 'Reporte rechazado y devuelto a pendiente', status: 'pendiente' };
  }

  // Si aún no se alcanza el umbral
  return { 
    message: 'Voto registrado correctamente', 
    confirms, 
    rejects, 
    required: hasEntityConfirmation ? 'Confirmación de entidad' : '3 confirmaciones' 
  };
}
} 