import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnalyticsService } from './analytics.service';
import { AnalyticsController } from './analytics.controller';
import { ApiUsageLog } from './entities/api-usage-log.entity';
import { UsageLoggingInterceptor } from './interceptors/usage-logging.interceptor';

@Module({
  imports: [TypeOrmModule.forFeature([ApiUsageLog])],
  controllers: [AnalyticsController],
  providers: [AnalyticsService, UsageLoggingInterceptor],
  exports: [AnalyticsService, UsageLoggingInterceptor],
})
export class AnalyticsModule {}
