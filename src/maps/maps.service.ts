import { Injectable } from '@nestjs/common';
import { ReportsService } from '../reports/reports.service';
import { MapFiltersDto } from './dto/map-filters.dto';
import { HeatmapQueryDto } from './dto/heatmap-query.dto';
import { 
  MapMarker, 
  HeatmapPoint, 
  MapCluster, 
  MapStats, 
  MapBounds, 
  MapResponse 
} from './interfaces/map-data.interface';
import axios from 'axios';

@Injectable()
export class MapsService {
  constructor(private readonly reportsService: ReportsService) {}

  // 🗺️ OBTENER MARCADORES PARA EL MAPA
  async getMapMarkers(filters: MapFiltersDto): Promise<MapResponse> {
    // Parsear bounds
    const bounds = this.parseBounds(filters.bounds);
    
    // Preparar filtros para ReportsService
    const reportFilters = {
      bounds,
      incidentTypes: filters.incidentTypes,
      statuses: filters.statuses,
      priorities: filters.priorities,
      district: filters.district,
      daysBack: filters.daysBack
    };

    // Obtener reportes del área
    const reports = await this.reportsService.getReportsForMap(reportFilters, filters.limit);

    // Convertir a formato de marcadores
    const markers: MapMarker[] = reports.map((report: any) => ({
      id: report.id,
      latitude: report.latitude,
      longitude: report.longitude,
      type: report.type,
      priority: report.priority as any,
      status: report.status as any,
      title: report.title,
      createdAt: report.createdAt,
      imageUrl: report.imageUrls?.[0] // Primera imagen
    }));

    // Calcular estadísticas
    const stats = this.calculateMapStats(reports);

    return {
      markers,
      stats,
      bounds,
      timestamp: new Date()
    };
  }

  // 🔥 DATOS PARA HEATMAP
  async getHeatmapData(query: HeatmapQueryDto): Promise<{ points: HeatmapPoint[] }> {
    const bounds = this.parseBounds(query.bounds);
    
    const filters = {
      bounds,
      incidentType: query.incidentType,
      period: query.period
    };

    const heatmapData = await this.reportsService.getHeatmapData(filters);

    const points: HeatmapPoint[] = heatmapData.map((point: any) => ({
      latitude: point.latitude,
      longitude: point.longitude,
      weight: point.weight
    }));

    return { points };
  }

  // 📊 CLUSTERING PARA ZOOM BAJO
  async getClustersData(filters: MapFiltersDto): Promise<{ clusters: MapCluster[] }> {
    const bounds = this.parseBounds(filters.bounds);
    
    const clusterFilters = {
      bounds,
      zoom: filters.zoom || 10,
      incidentTypes: filters.incidentTypes,
      statuses: filters.statuses
    };

    const clustersData = await this.reportsService.getClustersData(clusterFilters);
    
    const clusters: MapCluster[] = clustersData.map(cluster => ({
      latitude: parseFloat(cluster.clusterLat),
      longitude: parseFloat(cluster.clusterLng),
      count: parseInt(cluster.count),
      types: [cluster.report_type],
      averagePriority: this.getPriorityValue(cluster.report_priority)
    }));

    return { clusters };
  }

  // 📍 BUSCAR REPORTES CERCA DE UN PUNTO
  async getNearbyReports(lat: number, lng: number, radius: number = 1000) {
    const reportFilters = {
      centerLat: lat,
      centerLng: lng,
      radius
    };

    const reports = await this.reportsService.getReportsForMap(reportFilters, 50);
    
    return {
      reports: reports.map((report: any) => ({
        id: report.id,
        title: report.title,
        type: report.type,
        distance: this.calculateDistance(lat, lng, report.latitude, report.longitude),
        priority: report.priority,
        status: report.status
      })),
      center: { lat, lng },
      radius
    };
  }

  // 📊 ESTADÍSTICAS POR ÁREA
  async getAreaStats(bounds: string) {
    const parsedBounds = this.parseBounds(bounds);
    
    const reportFilters = {
      bounds: parsedBounds
    };

    const reports = await this.reportsService.getReportsForMap(reportFilters, 10000);
    return this.calculateMapStats(reports);
  }

  // 🌍 OBTENER DISTRITO A PARTIR DE COORDENADAS
  async getDistrictFromLocation(lat: number, lng: number): Promise<string | null> {
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`;
    const response = await axios.get(url);

    const results = response.data.results;
    if (!results.length) return null;

    // Busca el componente de tipo 'administrative_area_level_2' (puede variar según país)
    const districtComponent = results[0].address_components.find((comp: any) =>
      comp.types.includes('administrative_area_level_2')
    );
    return districtComponent ? districtComponent.long_name : null;
  }

  // 🔧 MÉTODOS PRIVADOS
  private parseBounds(boundsString: string): MapBounds {
    const coords = boundsString.split(',').map(Number);
    if (coords.length !== 4) {
      throw new Error('Bounds debe tener formato: "lat1,lng1,lat2,lng2"');
    }
    
    return {
      lat1: coords[0],
      lng1: coords[1], 
      lat2: coords[2],
      lng2: coords[3]
    };
  }

  private calculateMapStats(reports: any[]): MapStats {
    const stats: MapStats = {
      totalReports: reports.length,
      byType: {},
      byPriority: {},
      byStatus: {},
      byDistrict: {},
      recentTrend: 'stable'
    };

    // Agrupar por categorías
    reports.forEach(report => {
      // Por tipo
      stats.byType[report.type] = (stats.byType[report.type] || 0) + 1;
      
      // Por prioridad
      stats.byPriority[report.priority] = (stats.byPriority[report.priority] || 0) + 1;
      
      // Por estado
      stats.byStatus[report.status] = (stats.byStatus[report.status] || 0) + 1;
      
      // Por distrito
      if (report.district) {
        stats.byDistrict[report.district] = (stats.byDistrict[report.district] || 0) + 1;
      }
    });

    // TODO: Calcular trend comparando con período anterior
    
    return stats;
  }

  private getPriorityValue(priority: string): number {
    const values: { [key: string]: number } = { // ✅ AGREGAR TIPO
      baja: 1, 
      media: 2, 
      alta: 3, 
      critica: 4 
    };
    return values[priority] || 2;
  }

  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    // Fórmula Haversine para calcular distancia
    const R = 6371000; // Radio de la Tierra en metros
    const dLat = this.toRadians(lat2 - lat1);
    const dLng = this.toRadians(lng2 - lng1);
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(this.toRadians(lat1)) * Math.cos(this.toRadians(lat2)) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}