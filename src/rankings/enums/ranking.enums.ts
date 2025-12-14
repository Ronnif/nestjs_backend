export enum RankingType {
  REPORTS_CREATED = 'reports_created',
  REPORTS_RESOLVED = 'reports_resolved', 
  TOTAL_POINTS = 'total_points',
  ACTIONS_COMPLETED = 'actions_completed',
  MONTHLY_ACTIVITY = 'monthly_activity',
  ENVIRONMENTAL_IMPACT = 'environmental_impact'
}

export enum TimePeriod {
  ALL_TIME = 'all_time',
  THIS_YEAR = 'this_year',
  THIS_MONTH = 'this_month',
  THIS_WEEK = 'this_week',
  TODAY = 'today'
}

export enum RankingScope {
  GLOBAL = 'global',
  BY_DISTRICT = 'by_district',
  BY_NEIGHBORHOOD = 'by_neighborhood',
  NEARBY_USERS = 'nearby_users'
}

// ✅ PUNTOS POR ACTIVIDAD
export const ACTIVITY_POINTS = {
  CREATE_REPORT: 10,
  RESOLVE_REPORT: 50,
  VERIFY_RESOLUTION: 25,
  COMPLETE_ACTION: 30,
  FIRST_REPORT_OF_DAY: 5,
  WEEKLY_STREAK: 20,
  MONTHLY_STREAK: 100,
  HELP_NEIGHBOR: 15,
  UPLOAD_PHOTO: 2,
  ADD_DESCRIPTION: 3
} as const;

// ✅ NIVELES DE USUARIO
export const USER_LEVELS = [
  { level: 1, name: 'Novato Eco', minPoints: 0, maxPoints: 99, badge: '🌱' },
  { level: 2, name: 'Vigilante Verde', minPoints: 100, maxPoints: 299, badge: '🔍' },
  { level: 3, name: 'Defensor Ambiental', minPoints: 300, maxPoints: 599, badge: '🛡️' },
  { level: 4, name: 'Guardián Urbano', minPoints: 600, maxPoints: 999, badge: '🏙️' },
  { level: 5, name: 'Eco Héroe', minPoints: 1000, maxPoints: 1999, badge: '🦸' },
  { level: 6, name: 'Campeón Verde', minPoints: 2000, maxPoints: 4999, badge: '🏆' },
  { level: 7, name: 'Leyenda Ecológica', minPoints: 5000, maxPoints: 9999, badge: '⭐' },
  { level: 8, name: 'Maestro Ambiental', minPoints: 10000, maxPoints: 19999, badge: '🧙' },
  { level: 9, name: 'Guardián del Planeta', minPoints: 20000, maxPoints: 49999, badge: '🌍' },
  { level: 10, name: 'Eco Inmortal', minPoints: 50000, maxPoints: Infinity, badge: '👑' }
] as const;