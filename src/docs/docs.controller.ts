import { Controller, Get, Post, Param, Body, HttpCode } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { DocsService } from './docs.service';
import { ReflectionService } from './reflection.service';
import { Documentation } from './entities/documentation.entity';

@Controller('api/docs')
@ApiTags('Documentation')
export class DocsController {
  constructor(private readonly docsService: DocsService, private readonly reflectionService: ReflectionService) {}

  @Post('generate')
  @HttpCode(200)
  @ApiOperation({ summary: 'Trigger documentation generation for all endpoints' })
  @ApiResponse({ status: 200, description: 'Documentation generation started' })
  async generateDocs(): Promise<{ message: string; jobId?: string }> {
    // TODO: Queue job for doc generation in Phase 4
    await this.reflectionService.scanAllEndpoints();
    return { message: 'Documentation generation queued' };
  }

  @Get()
  @ApiOperation({ summary: 'Get all generated documentation' })
  @ApiResponse({ status: 200, type: [Documentation] })
  async getAllDocs(): Promise<Documentation[]> {
    return this.docsService.findAll();
  }

  @Get(':path/:method')
  @ApiOperation({ summary: 'Get documentation for a specific endpoint' })
  @ApiResponse({ status: 200, type: Documentation })
  async getEndpointDocs(@Param('path') path: string, @Param('method') method: string): Promise<Documentation | null> {
    return this.docsService.findByEndpoint(path, method.toUpperCase());
  }
}
