import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LeaderboardQueryDto } from './dto/leaderboard-query.dto';
import { PointsService } from '../points/points.service';
import {
  RankingUser,
  UserLevel,
  UserStats,
  LeaderboardResponse,
  DistrictRanking,
  Achievement,
  Badge
} from './interfaces/ranking.interface';
import {
  RankingType,
  TimePeriod,
  RankingScope,
  ACTIVITY_POINTS,
  USER_LEVELS
} from './enums/ranking.enums';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class RankingsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly pointsService: PointsService,
    private readonly realtimeGateway: RealtimeGateway,
    private readonly notificationsService: NotificationsService, // <-- agrega esto
  ) {}

  // OBTENER LEADERBOARD PRINCIPAL
  async getLeaderboard(query: LeaderboardQueryDto, currentUserId?: number): Promise<LeaderboardResponse> {
    const period = query.period || TimePeriod.ALL_TIME;
    const scope = query.scope || RankingScope.GLOBAL;
    const type = query.type || RankingType.TOTAL_POINTS;
    const page = query.page || 1;
    const limit = query.limit || 20;

    // Filtros
    const where: any = {};
    if (scope === RankingScope.BY_DISTRICT && query.district) {
      where.districtId = query.district;
    }

    // Orden
    let orderBy: any = { totalPoints: 'desc' };
    if (type === RankingType.REPORTS_CREATED) orderBy = { reportsCreated: 'desc' };
    if (type === RankingType.REPORTS_RESOLVED) orderBy = { reportsResolved: 'desc' };

    // Consulta usuarios
    const users = await this.prisma.user.findMany({
      where: { ...where,
      role: 'user',
      },
      skip: (page - 1) * limit,
      take: limit,
      orderBy,
      include: {
        reports: true,
        resolvedReports: true,
      },
    });

    // Procesar resultados
    const rankings: RankingUser[] = await Promise.all(users.map(async (user:any, index:number) => {
      const reportsCreated = user.reports.length;
      const reportsResolved = user.resolvedReports.length;

      const stats: UserStats = {
        reportsCreated,
        reportsResolved,
        actionsCompleted: 0,
        pointsThisMonth: 0,
        pointsThisWeek: 0,
        streakDays: 0,
        helpedNeighbors: 0,
        environmentalImpact: reportsCreated * 10 + reportsResolved * 50
      };

      const level = this.calculateUserLevel(user.totalPoints || 0);

      return {
        id: user.id,
        username: user.username || `User${user.id}`,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl ?? undefined,
        totalPoints: user.totalPoints || 0,
        position: (page - 1) * limit + index + 1,
        level,
        stats,
        badges: [] as Badge[],
        isCurrentUser: user.id === currentUserId
      };
    }));

    // Usuario actual
    let currentUser: RankingUser | null = null;
    if (currentUserId && !rankings.find(r => r.id === currentUserId)) {
      currentUser = await this.getCurrentUserRanking(currentUserId, query);
    }

    const totalUsers = await this.prisma.user.count({ where });

    return {
      rankings,
      currentUser,
      totalUsers,
      period: period.toString(),
      type: type.toString(),
      scope: scope.toString(),
      lastUpdated: new Date()
    };
  }

  // OBTENER ESTADÍSTICAS DE USUARIO
  async getUserStats(userId: number, period: TimePeriod = TimePeriod.ALL_TIME): Promise<UserStats> {
    const reportsCreated = await this.prisma.incidentReport.count({ where: { userId } });
    const reportsResolved = await this.prisma.incidentReport.count({ where: { resolvedByUserId: userId, status: 'resuelto' } });

    return {
      reportsCreated,
      reportsResolved,
      actionsCompleted: 0,
      pointsThisMonth: 0,
      pointsThisWeek: 0,
      streakDays: 0,
      helpedNeighbors: 0,
      environmentalImpact: reportsCreated * 10 + reportsResolved * 50
    };
  }

  // CALCULAR NIVEL DE USUARIO
  calculateUserLevel(totalPoints: number): UserLevel {
    let currentLevel: any = USER_LEVELS[0];
    for (let i = USER_LEVELS.length - 1; i >= 0; i--) {
      if (totalPoints >= USER_LEVELS[i].minPoints) {
        currentLevel = USER_LEVELS[i];
        break;
      }
    }
    const nextLevel: any = USER_LEVELS.find(level => level.level === currentLevel.level + 1);
    let progressToNext = 100;
    if (nextLevel) {
      const pointsInCurrentLevel = totalPoints - currentLevel.minPoints;
      const pointsNeededForNext = nextLevel.minPoints - currentLevel.minPoints;
      progressToNext = Math.min(Math.round((pointsInCurrentLevel / pointsNeededForNext) * 100), 100);
    }
    return {
      level: currentLevel.level,
      name: currentLevel.name,
      badge: currentLevel.badge,
      minPoints: currentLevel.minPoints,
      maxPoints: currentLevel.maxPoints,
      progressToNext
    };
  }

  // RANKINGS POR DISTRITO
  async getDistrictRankings(): Promise<DistrictRanking[]> {
    const districts = await this.prisma.user.groupBy({
      by: ['districtId'],
      where: { districtId: { not: null } },
      _count: { id: true },
      _avg: { totalPoints: true },
      _sum: { totalPoints: true },
    });

    const rankings = await Promise.all(
      districts.map(async (stat:any, index:number) => {
        const topUsers = await this.getTopUsersByDistrict(stat.district, 3);
        return {
          district: stat.district,
          totalUsers: stat._count.id,
          averagePoints: Math.round(stat._avg.totalPoints ?? 0),
          totalReports: 0, // Puedes calcular con otra consulta
          resolvedReports: 0, // Puedes calcular con otra consulta
          position: index + 1,
          topUsers
        };
      })
    );

    return rankings;
  }

  // TOP USUARIOS POR DISTRITO
  async getTopUsersByDistrict(district: number, limit: number = 10): Promise<RankingUser[]> {
    const users = await this.prisma.user.findMany({
      where: { districtId: district },
      orderBy: { totalPoints: 'desc' },
      take: limit,
      include: {
        reports: true,
        resolvedReports: true,
      },
    });

    return users.map((user:any, index:number  ) => {
      const reportsCreated = user.reports.length;
      const reportsResolved = user.resolvedReports.length;
      const stats: UserStats = {
        reportsCreated,
        reportsResolved,
        actionsCompleted: 0,
        pointsThisMonth: 0,
        pointsThisWeek: 0,
        streakDays: 0,
        helpedNeighbors: 0,
        environmentalImpact: reportsCreated * 10 + reportsResolved * 50
      };
      return {
        id: user.id,
        username: user.username || `User${user.id}`,
        firstName: user.firstName,
        lastName: user.lastName,
        avatarUrl: user.avatarUrl ?? undefined,
        totalPoints: user.totalPoints || 0,
        position: index + 1,
        level: this.calculateUserLevel(user.totalPoints || 0),
        stats,
        badges: [] as Badge[]
      };
    });
  }

  // POSICIÓN DEL USUARIO ACTUAL
  async getCurrentUserRanking(userId: number, query: LeaderboardQueryDto): Promise<RankingUser | null> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) return null;
    const betterUsersCount = await this.prisma.user.count({
      where: { totalPoints: { gt: user.totalPoints || 0 } }
    });
    const stats = await this.getUserStats(userId, query.period);
    const level = this.calculateUserLevel(user.totalPoints || 0);
    return {
      id: user.id,
      username: user.username || `User${user.id}`,
      firstName: user.firstName,
      lastName: user.lastName,
      avatarUrl: user.avatarUrl ?? undefined,
      totalPoints: user.totalPoints || 0,
      position: betterUsersCount + 1,
      level,
      stats,
      badges: [] as Badge[],
      isCurrentUser: true
    };
  }

  // LOGROS DE USUARIO
  async getUserAchievements(userId: number): Promise<Achievement[]> {
    const stats = await this.getUserStats(userId, TimePeriod.ALL_TIME);
    const achievements: Achievement[] = [
      {
        id: 'first_report',
        title: 'Primer Reporte',
        description: 'Crea tu primer reporte ambiental',
        icon: '📝',
        category: 'reporting',
        requirement: 1,
        points: 10,
        rarity: 'common',
        isUnlocked: stats.reportsCreated >= 1,
        progress: Math.min((stats.reportsCreated / 1) * 100, 100),
        unlockedAt: stats.reportsCreated >= 1 ? new Date() : undefined
      },
    ];
    return achievements;
  }

  // AGREGAR PUNTOS A USUARIO
  async awardPoints(userId: number, activityType: string, points?: number): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.role !== 'user') return; // Solo usuarios reciben puntos

    const pointsToAdd = points || (ACTIVITY_POINTS as Record<string, number>)[activityType.toUpperCase()] || 0;
    if (pointsToAdd <= 0) return;

    const REDEMPTION_THRESHOLD = 100; // Cambia este valor según tu lógica

    const wasBelowThreshold = (user.totalPoints || 0) < REDEMPTION_THRESHOLD;
    const willBeAboveThreshold = (user.totalPoints || 0) + pointsToAdd >= REDEMPTION_THRESHOLD;

    await this.prisma.user.update({
      where: { id: userId },
      data: { totalPoints: { increment: pointsToAdd } }
    });

    await this.pointsService.create({
      userId,
      type: activityType,
      points: pointsToAdd,
      description: `Puntos por ${activityType}`
    });

    // Emitir evento de ranking actualizado
    const ranking = await this.getLeaderboard({});
    this.realtimeGateway.emitRankingUpdate(ranking);

    // Notificar si el usuario cruza el umbral de canje
    if (wasBelowThreshold && willBeAboveThreshold) {
      await this.notificationsService.create({
        userId,
        title: '¡Felicitaciones!',
        message: `Has alcanzado los puntos necesarios para solicitar un canje de recompensa.`,
        type: 'reward',
      });
    }
  }

  // MÉTRICAS GLOBALES
  async getGlobalStats(): Promise<any> {
    const [userStats, reportStats] = await Promise.all([
      this.prisma.user.aggregate({
        _count: { id: true },
        _sum: { totalPoints: true },
        _avg: { totalPoints: true }
      }),
      this.prisma.incidentReport.aggregate({
        _count: { id: true },
      })
    ]);
    return {
      totalUsers: userStats._count.id,
      totalPoints: userStats._sum.totalPoints ?? 0,
      averagePointsPerUser: Math.round(userStats._avg.totalPoints ?? 0),
      totalReports: reportStats._count.id,
      resolvedReports: 0, // Puedes calcular con otra consulta
      resolutionRate: 0   // Puedes calcular con otra consulta
    };
  }

  async getMostContaminatedSubdivisionsByDistrict(districtId: number, limit = 12) {
    const district = await this.prisma.district.findUnique({ where: { id: districtId } });
    if (!district) {
      throw new NotFoundException(`District with id ${districtId} not found`);
    }

    const subdivisions = await this.prisma.subdivision.findMany({
      where: { districtId },
      include: { incidentReports: true },
    });

    if (subdivisions.length === 0) {
      throw new NotFoundException('No subdivisions found for this district');
    }

    // Ordena por cantidad de reportes
    const CONTAMINATION_THRESHOLD = 20; // Ajusta según tu lógica

    const ranked = subdivisions
      .map((s: any) => ({
        id: s.id,
        name: s.name,
        reportCount: s.incidentReports.length,
        districtId: s.districtId
      }))
      .sort((a: any, b: any) => b.reportCount - a.reportCount)
      .slice(0, limit);

    // Notificar usuarios de zonas contaminadas
    for (const subdivision of ranked) {
      if (subdivision.reportCount >= CONTAMINATION_THRESHOLD) {

        const users = await this.prisma.user.findMany({
          where: { districtId: subdivision.districtId },
          select: { id: true },
        });

        // Ejemplo: verifica si ya existe una notificación reciente
        for (const user of users) {
          const recentAlert = await this.prisma.notification.findFirst({
            where: {
              userId: user.id,
              type: 'alert',
              title: '¡Alerta ambiental!',
              message: { contains: subdivision.name },
              createdAt: { gte: new Date(Date.now() - 1000 * 60 * 60 * 24) } // en las últimas 24h
            }
          });
          if (!recentAlert) {
            await this.notificationsService.create({
              userId: user.id,
              title: '¡Alerta ambiental!',
              message: `Tu zona (${subdivision.name}) tiene un alto nivel de reportes. ¡Ayuda a mejorarla!`,
              type: 'alert',
            });
          }
        }
      }
    }

    return ranked;
  }
}