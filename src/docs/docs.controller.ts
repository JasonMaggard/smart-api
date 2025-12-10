import { Controller, Get, Post, Param, Body, HttpCode, BadRequestException, HttpException, HttpStatus, Query } from '@nestjs/common';
import { LLMService, EndpointMetadata } from '../llm/llm.service';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bull';
import type { Queue } from 'bull';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { DocsService } from './docs.service';
import { ReflectionService } from './reflection.service';
import { Documentation } from './entities/documentation.entity';

@Controller('api/docs')
@ApiTags('Documentation')
export class DocsController {
  // track last enqueue time (per-process safety cooldown)
  private static lastGenerateAt = 0;

  constructor(
    private readonly docsService: DocsService,
    private readonly reflectionService: ReflectionService,
    private readonly llmService: LLMService,
    @InjectQueue('documentation') private readonly docQueue?: Queue,
    private readonly configService?: ConfigService,
  ) {}

  @Post('generate')
  @HttpCode(200)
  @ApiOperation({ summary: 'Trigger documentation generation for all endpoints' })
  @ApiResponse({ status: 200, description: 'Documentation generation started' })
  async generateDocs(@Body() body?: { limit?: number; confirm?: boolean; paths?: string[] }): Promise<{ message: string; enqueued?: number }> {
    // Phase 2: refresh metadata, Phase 4: enqueue jobs to generate docs
    const endpoints = await this.reflectionService.refresh();

    if (!this.docQueue) {
      return { message: 'Queue not available; metadata refreshed', enqueued: 0 };
    }

    const maxDefault = parseInt(String(this.configService?.get<number>('MAX_DOC_ENQUEUE') ?? 50), 10) || 50;
    const cooldownSeconds = parseInt(String(this.configService?.get<number>('DOC_GENERATE_COOLDOWN_SECONDS') ?? 60), 10) || 60;
    const limit = body?.limit && Number(body.limit) > 0 ? Math.min(Number(body.limit), 1000) : maxDefault; // absolute cap

    // if cooldown in effect and not confirmed, reject
    const now = Date.now();
    if (!body?.confirm && DocsController.lastGenerateAt && now - DocsController.lastGenerateAt < cooldownSeconds * 1000) {
      const retryAfter = Math.ceil((cooldownSeconds * 1000 - (now - DocsController.lastGenerateAt)) / 1000);
      throw new HttpException(`Cooldown active. Try again in ${retryAfter} seconds or set { confirm: true } to override.`, HttpStatus.TOO_MANY_REQUESTS);
    }

    // optionally filter endpoints by provided paths
    let toEnqueue = endpoints;
    if (body?.paths && Array.isArray(body.paths) && body.paths.length > 0) {
      const set = new Set(body.paths);
      toEnqueue = endpoints.filter((e) => set.has(e.path) || set.has(e.fullPath));
    }

    if (toEnqueue.length === 0) {
      return { message: 'No endpoints discovered to enqueue', enqueued: 0 };
    }

    if (!body?.confirm && toEnqueue.length > limit) {
      throw new BadRequestException({ message: 'Too many endpoints to enqueue', discovered: toEnqueue.length, limit });
    }

    // Enqueue up to limit
    const slice = toEnqueue.slice(0, limit);
    const jobs = slice.map((ep) => {
      const endpointId = `${ep.fullPath}:${ep.method}`;
      const data = {
        endpointId,
        metadata: {
          path: ep.path,
          fullPath: ep.fullPath,
          method: ep.method,
          parameters: ep.parameters ?? undefined,
          responseType: ep.returnType ?? undefined,
          decorators: ep.rawMetadata ?? {},
          handlerSource: ep.handlerSource,
        },
      };
      return this.docQueue!.add('generate', data);
    });

    await Promise.all(jobs);

    DocsController.lastGenerateAt = Date.now();

    return { message: `Enqueued ${slice.length} documentation jobs`, enqueued: slice.length };
  }

  @Post('generate-one')
  @HttpCode(200)
  async generateOne(@Body() body: { path: string; method: string }): Promise<{ message: string; doc?: any }> {
    if (!body || !body.path) {
      throw new BadRequestException('Body with "path" is required');
    }

    const path = body.path;
    const method = (body.method || 'GET').toUpperCase();

    // find discovered metadata for this endpoint
    const md = (await this.reflectionService.extractEndpointMetadata()).find((e) => e.path === path && e.method === method);

    const endpointMeta: EndpointMetadata = md
      ? { path: md.path, method: md.method, parameters: md.parameters ?? undefined, responseType: md.returnType ?? undefined, handlerSource: md.handlerSource }
      : { path, method };

    if (!this.llmService) {
      return { message: 'LLMService not available (not injected)', doc: null };
    }

    const result = await this.llmService.generateDocumentation(endpointMeta);

    // map result into Documentation entity fields
    const payload = {
      endpoint_path: md?.fullPath || path,
      http_method: method,
      description: result.description || null,
      parameters: result.parameters || null,
      response_schema: null,
      code_examples: result.examples || null,
      llm_model: result.model || null,
      token_count: result.tokenCount || null,
    } as any;

    // persist (create or update)
    const existing = await this.docsService.findByEndpoint(md?.fullPath || path, method);
    if (existing) {
      await this.docsService.update(existing.id, payload);
      const updated = await this.docsService.findByEndpoint(md?.fullPath || path, method);
      return { message: 'Updated documentation', doc: updated };
    }

    const created = await this.docsService.create(payload);
    return { message: 'Created documentation', doc: created };
  }

  @Get('all')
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

  @Get('metadata')
  @ApiOperation({ summary: 'Get discovered endpoint metadata' })
  async getDiscoveredMetadata(): Promise<any> {
    return this.reflectionService.extractEndpointMetadata();
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Re-scan controllers and refresh discovered metadata' })
  async refreshMetadata(): Promise<{ message: string; count: number }> {
    const endpoints = await this.reflectionService.refresh();
    return { message: 'Refreshed metadata', count: endpoints.length };
  }
}
