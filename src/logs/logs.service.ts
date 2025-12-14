import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Log, LogDocument } from './schemas/log.schema';
import { CreateLogDto } from './dto/create-log.dto';
import { UpdateLogDto } from './dto/update-log.dto';
import { ListLogsQuery } from './dto/list-logs.query';

@Injectable()
export class LogsService {
  private readonly logger = new Logger(LogsService.name);

  constructor(
    @InjectModel(Log.name) private readonly logModel: Model<LogDocument>,
  ) {
    this.logger.log('LogsService conectado a MongoDB');
  }

  create(dto: CreateLogDto) {
  const log = new this.logModel(dto);
  return log.save().then(saved => {
    this.logger.log('Log guardado en MongoDB:', saved);
    return saved;
  });
}

  async findAll(query: ListLogsQuery) {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(Math.max(1, query.limit || 10), 100);
    const filter: any = {};

    if (query.action) filter.action = query.action;
    if (query.userId !== undefined) filter.userId = query.userId;

    const [items, total] = await Promise.all([
      this.logModel
        .find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.logModel.countDocuments(filter).exec(),
    ]);

    return { items, total, page, limit };
  }

  async findOne(id: string) {
    if (!id) throw new NotFoundException('Log not found');
    const log = await this.logModel.findById(id).lean().exec();
    if (!log) throw new NotFoundException('Log not found');
    return log;
  }

  async update(id: string, dto: UpdateLogDto) {
    if (!id) throw new NotFoundException('Log not found');
    const log = await this.logModel.findByIdAndUpdate(id, dto, { new: true }).exec();
    if (!log) throw new NotFoundException('Log not found');
    return log;
  }

  async remove(id: string) {
    if (!id) throw new NotFoundException('Log not found');
    const result = await this.logModel.findByIdAndDelete(id).exec();
    if (!result) throw new NotFoundException('Log not found');
  }
}