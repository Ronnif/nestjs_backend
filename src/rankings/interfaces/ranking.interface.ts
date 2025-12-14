export interface RankingUser {
  id: number;
  username: string;
  firstName?: string;
  lastName?: string;
  avatarUrl?: string;
  totalPoints: number;
  position: number;
  level: UserLevel;
  stats: UserStats;
  badges: Badge[];
  isCurrentUser?: boolean;
}

export interface UserLevel {
  level: number;
  name: string;
  badge: string;
  minPoints: number;
  maxPoints: number;
  progressToNext: number; // Porcentaje 0-100
}

export interface UserStats {
  reportsCreated: number;
  reportsResolved: number;
  actionsCompleted: number;
  pointsThisMonth: number;
  pointsThisWeek: number;
  streakDays: number;
  helpedNeighbors: number;
  environmentalImpact: number; // Métrica calculada
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlockedAt: Date;
}

export interface LeaderboardResponse {
  rankings: RankingUser[];
  currentUser: RankingUser | null;
  totalUsers: number;
  period: string;
  type: string;
  scope: string;
  lastUpdated: Date;
}

export interface DistrictRanking {
  district: string;
  totalUsers: number;
  averagePoints: number;
  totalReports: number;
  resolvedReports: number;
  position: number;
  topUsers: RankingUser[];
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'reporting' | 'resolving' | 'community' | 'streak' | 'special';
  requirement: number;
  points: number;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  isUnlocked: boolean;
  progress: number; // 0-100
  unlockedAt?: Date;
}