import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';

@Controller('api/analytics')
@ApiTags('Analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('stats')
  @ApiOperation({ summary: 'Get aggregated statistics for all endpoints' })
  @ApiResponse({ status: 200, description: 'Endpoint statistics' })
  async getAllStats(): Promise<Array<any>> {
    return this.analyticsService.getAllStats();
  }

  @Get('stats/:path/:method')
  @ApiOperation({ summary: 'Get statistics for a specific endpoint' })
  @ApiResponse({ status: 200, description: 'Endpoint statistics or null if not found' })
  async getEndpointStats(@Param('path') path: string, @Param('method') method: string): Promise<any> {
    return this.analyticsService.getEndpointStats(path, method.toUpperCase());
  }
}
