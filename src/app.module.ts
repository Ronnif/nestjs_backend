import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from './config/configuration';
import { validationSchema } from './config/validation';
import { DatabaseModule } from './database/database.module';
import { MongooseModule } from '@nestjs/mongoose';

// Feature Modules
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { ReportsModule } from './reports/reports.module';
import { ActionsModule } from './actions/actions.module';
import { PointsModule } from './points/points.module';
import { RewardsModule } from './rewards/rewards.module';
import { RankingsModule } from './rankings/rankings.module';
import { NotificationsModule } from './notifications/notifications.module';
import { TipsModule } from './tips/tips.module';
import { ImagesModule } from './images/images.module';
import { MapsModule } from './maps/maps.module';
import { LogsModule } from './logs/logs.module';
import { HealthModule } from './health/health.module';
import { TerritorialModule } from './territorial/territorial.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration], validationSchema }),
    DatabaseModule,
    MongooseModule.forRootAsync({
      useFactory: () => {
        console.log('Mongo URI:', process.env.MONGO_URI);
        console.log('Mongo DB:', process.env.MONGO_DB);
        return {
          uri: process.env.MONGO_URI ?? 'mongodb://localhost:27017',
          dbName: process.env.MONGO_DB ?? 'mobileapp',
        };
      },
    }),
    UsersModule,
    AuthModule,
    ReportsModule,
    ActionsModule,
    PointsModule,
    RewardsModule,
    RankingsModule,
    NotificationsModule,
    TipsModule,
    ImagesModule,
    MapsModule,
    LogsModule,
    HealthModule,
    TerritorialModule,
  ],
})
export class AppModule {}