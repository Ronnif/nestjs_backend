import { 
  Controller, Get, Post, Query, Param, ParseIntPipe, Body, UseGuards 
} from '@nestjs/common';
import { 
  ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, 
  ApiParam, ApiQuery
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GetUser, JwtUser } from '../common/decorators';
import { RankingsService } from './rankings.service';
import { LeaderboardQueryDto } from './dto/leaderboard-query.dto';
import { UserStatsQueryDto, UpdateUserStatsDto } from './dto/user-stats.dto';

@ApiTags('Rankings - Sistema de Puntos y Clasificaciones')
@Controller('rankings')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class RankingsController {
  constructor(private readonly rankingsService: RankingsService) {}

  @Get('leaderboard')
  @ApiOperation({ 
    summary: 'Obtener tabla de clasificaciones (leaderboard)',
    description: 'Devuelve el ranking de usuarios según diferentes criterios y períodos'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Leaderboard obtenido exitosamente',
    schema: {
      type: 'object',
      properties: {
        rankings: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              username: { type: 'string' },
              firstName: { type: 'string' },
              lastName: { type: 'string' },
              avatarUrl: { type: 'string' },
              totalPoints: { type: 'number' },
              position: { type: 'number' },
              level: { type: 'object' },
              stats: { type: 'object' },
              badges: { type: 'array' },
              isCurrentUser: { type: 'boolean' }
            }
          }
        },
        currentUser: { type: 'object' },
        totalUsers: { type: 'number' },
        period: { type: 'string' },
        type: { type: 'string' },
        scope: { type: 'string' },
        lastUpdated: { type: 'string' }
      }
    }
  })
  async getLeaderboard(
    @Query() query: LeaderboardQueryDto,
    @GetUser() user: JwtUser
  ) {
    return this.rankingsService.getLeaderboard(query, user.id);
  }

  @Get('districts')
  @ApiOperation({ 
    summary: 'Rankings por distrito',
    description: 'Obtiene clasificación de distritos según actividad ambiental'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Rankings de distritos obtenidos',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          district: { type: 'string' },
          totalUsers: { type: 'number' },
          averagePoints: { type: 'number' },
          totalReports: { type: 'number' },
          resolvedReports: { type: 'number' },
          position: { type: 'number' },
          topUsers: { type: 'array' }
        }
      }
    }
  })
  async getDistrictRankings() {
    return this.rankingsService.getDistrictRankings();
  }

  @Get('district/:district/top')
  @ApiOperation({ 
    summary: 'Top usuarios de un distrito específico',
    description: 'Obtiene los mejores usuarios de un distrito determinado'
  })
  @ApiParam({ name: 'district', description: 'Nombre del distrito' })
  @ApiQuery({ name: 'limit', description: 'Número de usuarios a devolver', required: false, type: 'number' })
  @ApiResponse({ 
    status: 200, 
    description: 'Top usuarios del distrito obtenidos'
  })
  async getTopUsersByDistrict(
    @Param('district', ParseIntPipe) district: number, // <-- Usa ParseIntPipe
    @Query('limit', ParseIntPipe) limit: number = 10
  ) {
    return this.rankingsService.getTopUsersByDistrict(district, limit);
  }

  @Get('me/stats')
  @ApiOperation({ 
    summary: 'Mis estadísticas personales',
    description: 'Obtiene estadísticas detalladas del usuario actual'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Estadísticas personales obtenidas',
    schema: {
      type: 'object',
      properties: {
        reportsCreated: { type: 'number' },
        reportsResolved: { type: 'number' },
        actionsCompleted: { type: 'number' },
        pointsThisMonth: { type: 'number' },
        pointsThisWeek: { type: 'number' },
        streakDays: { type: 'number' },
        helpedNeighbors: { type: 'number' },
        environmentalImpact: { type: 'number' }
      }
    }
  })
  async getMyStats(
    @Query() query: UserStatsQueryDto,
    @GetUser() user: JwtUser
  ) {
    return this.rankingsService.getUserStats(user.id, query.period);
  }

  @Get('me/position')
  @ApiOperation({ 
    summary: 'Mi posición en el ranking',
    description: 'Obtiene la posición actual del usuario en diferentes rankings'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Posición en rankings obtenida'
  })
  async getMyPosition(
    @Query() query: LeaderboardQueryDto,
    @GetUser() user: JwtUser
  ) {
    return this.rankingsService.getCurrentUserRanking(user.id, query);
  }

  @Get('me/level')
  @ApiOperation({ 
    summary: 'Mi nivel y progreso actual',
    description: 'Obtiene información detallada del nivel del usuario y progreso'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Información de nivel obtenida',
    schema: {
      type: 'object',
      properties: {
        level: { type: 'number' },
        name: { type: 'string' },
        badge: { type: 'string' },
        minPoints: { type: 'number' },
        maxPoints: { type: 'number' },
        progressToNext: { type: 'number' }
      }
    }
  })
  async getMyLevel(@GetUser() user: JwtUser) {
    const userStats = await this.rankingsService.getUserStats(user.id);
    // Obtén el usuario directamente con Prisma
    const userEntity = await this.rankingsService['prisma'].user.findUnique({
      where: { id: user.id },
      select: { id: true, totalPoints: true }
    });
    const totalPoints = userEntity?.totalPoints || 0;
    return this.rankingsService.calculateUserLevel(totalPoints);
  }

  @Get('me/achievements')
  @ApiOperation({ 
    summary: 'Mis logros y progreso',
    description: 'Obtiene todos los logros del usuario, desbloqueados y pendientes'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Logros obtenidos',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
          icon: { type: 'string' },
          category: { type: 'string' },
          requirement: { type: 'number' },
          points: { type: 'number' },
          rarity: { type: 'string' },
          isUnlocked: { type: 'boolean' },
          progress: { type: 'number' },
          unlockedAt: { type: 'string' }
        }
      }
    }
  })
  async getMyAchievements(@GetUser() user: JwtUser) {
    return this.rankingsService.getUserAchievements(user.id);
  }

  @Get('stats/global')
  @ApiOperation({ 
    summary: 'Estadísticas globales de la plataforma',
    description: 'Métricas generales de usuarios, puntos y actividad'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Estadísticas globales obtenidas',
    schema: {
      type: 'object',
      properties: {
        totalUsers: { type: 'number' },
        totalPoints: { type: 'number' },
        averagePointsPerUser: { type: 'number' },
        totalReports: { type: 'number' },
        resolvedReports: { type: 'number' },
        resolutionRate: { type: 'number' }
      }
    }
  })
  async getGlobalStats() {
    return this.rankingsService.getGlobalStats();
  }

  @Get('user/:id/stats')
  @ApiOperation({ 
    summary: 'Estadísticas de usuario específico',
    description: 'Obtiene estadísticas públicas de cualquier usuario'
  })
  @ApiParam({ name: 'id', description: 'ID del usuario' })
  @ApiResponse({ 
    status: 200, 
    description: 'Estadísticas del usuario obtenidas'
  })
  async getUserStats(
    @Param('id', ParseIntPipe) userId: number,
    @Query() query: UserStatsQueryDto
  ) {
    return this.rankingsService.getUserStats(userId, query.period);
  }

  @Get('user/:id/achievements')
  @ApiOperation({ 
    summary: 'Logros de usuario específico',
    description: 'Ver logros públicos de cualquier usuario'
  })
  @ApiParam({ name: 'id', description: 'ID del usuario' })
  @ApiResponse({ 
    status: 200, 
    description: 'Logros del usuario obtenidos'
  })
  async getUserAchievements(@Param('id', ParseIntPipe) userId: number) {
    return this.rankingsService.getUserAchievements(userId);
  }

  @Post('award-points')
  @ApiOperation({ 
    summary: 'Otorgar puntos a usuario (Admin/Sistema)',
    description: 'Endpoint interno para otorgar puntos por actividades'
  })
  @ApiResponse({ status: 200, description: 'Puntos otorgados exitosamente' })
  @ApiResponse({ status: 403, description: 'Sin permisos de administrador' })
  async awardPoints(
    @Body() updateDto: UpdateUserStatsDto,
    @GetUser() user: JwtUser
  ) {
    // TODO: Implementar guard de admin
    if (updateDto.pointsToAdd && updateDto.activityType) {
      await this.rankingsService.awardPoints(
        user.id, 
        updateDto.activityType, 
        updateDto.pointsToAdd
      );
    }
    
    return { 
      message: 'Puntos otorgados exitosamente',
      points: updateDto.pointsToAdd,
      activity: updateDto.activityType
    };
  }

  @Get('levels')
  @ApiOperation({ 
    summary: 'Información de todos los niveles disponibles',
    description: 'Obtiene la estructura completa de niveles y requisitos'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Niveles obtenidos',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          level: { type: 'number' },
          name: { type: 'string' },
          minPoints: { type: 'number' },
          maxPoints: { type: 'number' },
          badge: { type: 'string' }
        }
      }
    }
  })
  async getAllLevels() {
    const { USER_LEVELS } = await import('./enums/ranking.enums');
    return USER_LEVELS;
  }

  @Get('activities/points')
  @ApiOperation({ 
    summary: 'Tabla de puntos por actividad',
    description: 'Muestra cuántos puntos otorga cada tipo de actividad'
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Tabla de puntos obtenida'
  })
  async getActivityPoints() {
    const { ACTIVITY_POINTS } = await import('./enums/ranking.enums');
    
    return {
      activities: ACTIVITY_POINTS,
      description: 'Puntos otorgados por cada tipo de actividad'
    };
  }
  @Get('subdivisions/by-district/:districtId')
  @ApiOperation({ 
    summary: 'Ranking de subdivisiones por distrito',
    description: 'Obtiene las subdivisiones más contaminadas de un distrito específico'
  })
  @ApiParam({ name: 'districtId', description: 'ID del distrito' })
  @ApiResponse({ status: 200, description: 'Ranking de subdivisiones obtenido' })
  getSubdivisionRanking(@Param('districtId', ParseIntPipe) districtId: number) {
    return this.rankingsService.getMostContaminatedSubdivisionsByDistrict(districtId);
  }
}