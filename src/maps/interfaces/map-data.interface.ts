export interface MapMarker {
  id: number;
  latitude: number;
  longitude: number;
  type: string;
  priority: 'baja' | 'media' | 'alta' | 'critica';
  status: 'pendiente' | 'en_proceso' | 'resuelto' | 'rechazado';
  title: string;
  district?: string;
  createdAt: Date;
  imageUrl?: string; // Primera imagen del reporte
}

export interface HeatmapPoint {
  latitude: number;
  longitude: number;
  weight: number; // Intensidad basada en prioridad y cantidad
}

export interface MapCluster {
  latitude: number;
  longitude: number;
  count: number;
  types: string[]; // Tipos de incidentes en el cluster
  averagePriority: number; // 1-4 (baja-critica)
  bounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  };
}

export interface MapStats {
  totalReports: number;
  byType: Record<string, number>;
  byPriority: Record<string, number>;
  byStatus: Record<string, number>;
  byDistrict: Record<string, number>;
  recentTrend: 'up' | 'down' | 'stable';
}

export interface MapBounds {
  lat1: number;
  lng1: number;
  lat2: number;
  lng2: number;
}

export interface MapResponse {
  markers: MapMarker[];
  stats: MapStats;
  bounds: MapBounds;
  timestamp: Date;
}