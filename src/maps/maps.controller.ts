import { 
  Controller, Get, Query, Param, ParseFloatPipe, UseGuards 
} from '@nestjs/common';
import { 
  ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, 
  ApiQuery, ApiParam
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { MapsService } from './maps.service';
import { MapFiltersDto } from './dto/map-filters.dto';
import { HeatmapQueryDto } from './dto/heatmap-query.dto';

@ApiTags('Maps - Geolocalización y Mapas')
@Controller('maps')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MapsController {
  constructor(private readonly mapsService: MapsService) {}

  @Get('markers')
  @ApiOperation({ 
    summary: 'Obtener marcadores para el mapa con filtros',
    description: 'Devuelve todos los reportes visibles en el área del mapa con filtros aplicados'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Marcadores obtenidos exitosamente',
    schema: {
      type: 'object',
      properties: {
        markers: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              latitude: { type: 'number' },
              longitude: { type: 'number' },
              type: { type: 'string' },
              priority: { type: 'string' },
              status: { type: 'string' },
              title: { type: 'string' },
              district: { type: 'string' },
              createdAt: { type: 'string' },
              imageUrl: { type: 'string' }
            }
          }
        },
        stats: { type: 'object' },
        bounds: { type: 'object' },
        timestamp: { type: 'string' }
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Filtros inválidos' })
  async getMapMarkers(@Query() filters: MapFiltersDto) {
    return this.mapsService.getMapMarkers(filters);
  }

  @Get('heatmap')
  @ApiOperation({ 
    summary: 'Datos para mapa de calor (heatmap)',
    description: 'Obtiene puntos de densidad para crear mapas de calor de incidentes'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Datos de heatmap obtenidos',
    schema: {
      type: 'object',
      properties: {
        points: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              latitude: { type: 'number' },
              longitude: { type: 'number' },
              weight: { type: 'number', description: 'Intensidad del punto' }
            }
          }
        }
      }
    }
  })
  async getHeatmapData(@Query() query: HeatmapQueryDto) {
    return this.mapsService.getHeatmapData(query);
  }

  @Get('clusters')
  @ApiOperation({ 
    summary: 'Datos agrupados para clustering',
    description: 'Obtiene reportes agrupados por proximidad, útil para zoom bajo'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Clusters obtenidos',
    schema: {
      type: 'object',
      properties: {
        clusters: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              latitude: { type: 'number' },
              longitude: { type: 'number' },
              count: { type: 'number' },
              types: { type: 'array', items: { type: 'string' } },
              averagePriority: { type: 'number' }
            }
          }
        }
      }
    }
  })
  async getClustersData(@Query() filters: MapFiltersDto) {
    return this.mapsService.getClustersData(filters);
  }

  @Get('nearby/:lat/:lng')
  @ApiOperation({ 
    summary: 'Buscar reportes cerca de un punto específico',
    description: 'Encuentra reportes dentro de un radio determinado'
  })
  @ApiParam({ name: 'lat', description: 'Latitud del punto central', type: 'number' })
  @ApiParam({ name: 'lng', description: 'Longitud del punto central', type: 'number' })
  @ApiQuery({ name: 'radius', description: 'Radio de búsqueda en metros', required: false, type: 'number' })
  @ApiResponse({ 
    status: 200, 
    description: 'Reportes cercanos encontrados',
    schema: {
      type: 'object',
      properties: {
        reports: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              title: { type: 'string' },
              type: { type: 'string' },
              distance: { type: 'number', description: 'Distancia en metros' },
              priority: { type: 'string' },
              status: { type: 'string' }
            }
          }
        },
        center: { 
          type: 'object',
          properties: {
            lat: { type: 'number' },
            lng: { type: 'number' }
          }
        },
        radius: { type: 'number' }
      }
    }
  })
  async getNearbyReports(
    @Param('lat', ParseFloatPipe) lat: number,
    @Param('lng', ParseFloatPipe) lng: number,
    @Query('radius', ParseFloatPipe) radius?: number
  ) {
    return this.mapsService.getNearbyReports(lat, lng, radius);
  }

  @Get('stats/area')
  @ApiOperation({ 
    summary: 'Estadísticas de reportes por área geográfica',
    description: 'Obtiene métricas y estadísticas de una zona específica del mapa'
  })
  @ApiQuery({ name: 'bounds', description: 'Límites del área: "lat1,lng1,lat2,lng2"', required: true })
  @ApiResponse({ 
    status: 200, 
    description: 'Estadísticas del área obtenidas',
    schema: {
      type: 'object',
      properties: {
        totalReports: { type: 'number' },
        byType: { type: 'object' },
        byPriority: { type: 'object' },
        byStatus: { type: 'object' },
        byDistrict: { type: 'object' },
        recentTrend: { type: 'string', enum: ['up', 'down', 'stable'] }
      }
    }
  })
  async getAreaStats(@Query('bounds') bounds: string) {
    return this.mapsService.getAreaStats(bounds);
  }

  @Get('districts')
  @ApiOperation({ 
    summary: 'Listado de distritos con reportes activos',
    description: 'Obtiene todos los distritos que tienen reportes registrados'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Distritos obtenidos',
    schema: {
      type: 'object',
      properties: {
        districts: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              totalReports: { type: 'number' },
              pendingReports: { type: 'number' },
              resolvedReports: { type: 'number' },
              bounds: {
                type: 'object',
                properties: {
                  north: { type: 'number' },
                  south: { type: 'number' },
                  east: { type: 'number' },
                  west: { type: 'number' }
                }
              }
            }
          }
        }
      }
    }
  })
  async getDistricts() {
    // TODO: Implementar método en service
    return {
      message: 'Endpoint de distritos - pendiente de implementación',
      districts: []
    };
  }

  @Get('hotspots')
  @ApiOperation({ 
    summary: 'Zonas críticas con alta concentración de reportes',
    description: 'Identifica áreas geográficas con mayor densidad de incidentes'
  })
  @ApiQuery({ name: 'type', description: 'Tipo de incidente específico', required: false })
  @ApiQuery({ name: 'priority', description: 'Prioridad mínima', required: false })
  @ApiResponse({ 
    status: 200, 
    description: 'Hotspots identificados',
    schema: {
      type: 'object',
      properties: {
        hotspots: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              center: {
                type: 'object',
                properties: {
                  lat: { type: 'number' },
                  lng: { type: 'number' }
                }
              },
              radius: { type: 'number' },
              intensity: { type: 'number' },
              reportCount: { type: 'number' },
              dominantType: { type: 'string' },
              riskLevel: { type: 'string', enum: ['bajo', 'medio', 'alto', 'crítico'] }
            }
          }
        }
      }
    }
  })
  async getHotspots(
    @Query('type') type?: string,
    @Query('priority') priority?: string
  ) {
    // TODO: Implementar análisis de hotspots
    return {
      message: 'Análisis de hotspots - pendiente de implementación',
      hotspots: []
    };
  }
}