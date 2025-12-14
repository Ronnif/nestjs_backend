import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type LogDocument = HydratedDocument<Log>;

@Schema({ timestamps: true, collection: 'logs' })
export class Log {
  @Prop({ required: true, trim: true, maxlength: 64 })
  action: string;

  @Prop({ trim: true, maxlength: 1024 })
  description?: string;

  @Prop()
  userId?: number;
}

export const LogSchema = SchemaFactory.createForClass(Log);

// TTL parametrizable por .env (por defecto 90 días)
const ttlDays = Number(process.env.LOG_TTL_DAYS ?? '90');
const ttlSeconds = Math.max(1, Math.floor(ttlDays * 24 * 60 * 60));

LogSchema.index({ createdAt: 1 }, { expireAfterSeconds: ttlSeconds });
LogSchema.index({ action: 1, createdAt: -1 });
LogSchema.index({ userId: 1, createdAt: -1 });