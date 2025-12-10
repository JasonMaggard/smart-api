import { Processor, Process } from '@nestjs/bull';
import type { Job } from 'bull';
import { GenerateDocsJob } from '../jobs/generate-docs.job';
import { LLMService } from '../../llm/llm.service';
import { DocsService } from '../../docs/docs.service';
import { Injectable } from '@nestjs/common';

@Processor('documentation')
@Injectable()
export class DocumentationProcessor {
  constructor(private readonly llmService: LLMService, private readonly docsService: DocsService) {}

  @Process('generate')
  async handleGeneration(job: Job<GenerateDocsJob>): Promise<{ success: boolean; endpointId: string }> {
    const { endpointId, metadata } = job.data;

    try {
      console.log(`Processing documentation for endpoint: ${metadata.method} ${metadata.path}`);

      const endpointMeta = {
        path: metadata.path,
        method: metadata.method,
        parameters: metadata.parameters ?? undefined,
        responseType: metadata.responseType ?? undefined,
        handlerSource: metadata.handlerSource,
      };

      // Generate documentation via LLM
      const result = await this.llmService.generateDocumentation(endpointMeta as any);

      // Map and persist
      const payload = {
        endpoint_path: metadata.fullPath,
        http_method: metadata.method,
        description: result.description || null,
        parameters: result.parameters || null,
        response_schema: null,
        code_examples: result.examples || null,
        llm_model: result.model || null,
        token_count: result.tokenCount || null,
      } as any;

      const existing = await this.docsService.findByEndpoint(metadata.fullPath, metadata.method);
      if (existing) {
        await this.docsService.update(existing.id, payload);
      } else {
        await this.docsService.create(payload);
      }

      return { success: true, endpointId };
    } catch (error) {
      console.error(`Error processing docs for ${endpointId}:`, error);
      throw error;
    }
  }
}
