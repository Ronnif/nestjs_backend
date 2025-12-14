import { Module } from '@nestjs/common';
import { MongooseModule, SchemaFactory } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { LogsController } from './logs.controller';
import { LogsService } from './logs.service';
import { Log } from './schemas/log.schema';

@Module({
  imports: [
    ConfigModule,
    MongooseModule.forFeatureAsync([
      {
        name: Log.name,
        inject: [ConfigService],
        useFactory: (cfg: ConfigService) => {
          const schema = SchemaFactory.createForClass(Log);

          schema.set('toJSON', {
            virtuals: true,
            versionKey: false,
            transform: (_doc: any, ret: any) => {
              ret.id = ret._id?.toString?.() ?? ret._id;
              delete ret._id;
              delete ret.__v;
              return ret;
            },
          });

          const ttlDays = Number(cfg.get('LOG_TTL_DAYS') ?? 90);
          if (ttlDays > 0) {
            schema.index({ createdAt: 1 }, { expireAfterSeconds: Math.floor(ttlDays * 86400) });
          }
          schema.index({ action: 1, createdAt: -1 });
          schema.index({ userId: 1, createdAt: -1 });

          return schema;
        },
      },
    ]),
  ],
  controllers: [LogsController],
  providers: [LogsService],
  exports: [LogsService],
})
export class LogsModule {}