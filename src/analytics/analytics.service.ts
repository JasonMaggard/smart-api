import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiUsageLog } from './entities/api-usage-log.entity';

@Injectable()
export class AnalyticsService {
  constructor(@InjectRepository(ApiUsageLog) private logsRepository: Repository<ApiUsageLog>) {}

  async logUsage(data: Partial<ApiUsageLog>): Promise<ApiUsageLog> {
    const log = this.logsRepository.create(data);
    return this.logsRepository.save(log);
  }

  async getEndpointStats(path: string, method: string): Promise<{
    totalCalls: number;
    avgResponseTime: number;
    lastCalled: Date;
  } | null> {
    const result = await this.logsRepository
      .createQueryBuilder('log')
      .select('COUNT(*)', 'totalCalls')
      .addSelect('AVG(log.response_time_ms)', 'avgResponseTime')
      .addSelect('MAX(log.created_at)', 'lastCalled')
      .where('log.endpoint_path = :path', { path })
      .andWhere('log.http_method = :method', { method })
      .getRawOne();

    if (!result || result.totalCalls === '0') return null;

    return {
      totalCalls: parseInt(result.totalCalls),
      avgResponseTime: parseFloat(result.avgResponseTime) || 0,
      lastCalled: result.lastCalled,
    };
  }

  async getAllStats(): Promise<Array<any>> {
    return this.logsRepository
      .createQueryBuilder('log')
      .select('log.endpoint_path', 'endpoint')
      .addSelect('log.http_method', 'method')
      .addSelect('COUNT(*)', 'calls')
      .addSelect('AVG(log.response_time_ms)', 'avgTime')
      .groupBy('log.endpoint_path, log.http_method')
      .getRawMany();
  }
}
