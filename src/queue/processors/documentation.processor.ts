import { Processor, Process } from '@nestjs/bull';
import type { Job } from 'bull';
import { GenerateDocsJob } from '../jobs/generate-docs.job';

@Processor('documentation')
export class DocumentationProcessor {
  @Process('generate')
  async handleGeneration(job: Job<GenerateDocsJob>): Promise<{ success: boolean; endpointId: string }> {
    const { endpointId, metadata } = job.data;

    try {
      console.log(`Processing documentation for endpoint: ${metadata.method} ${metadata.path}`);
      
      // TODO: Integrate with LLMService to generate docs
      // TODO: Save results to database via DocsService
      
      return { success: true, endpointId };
    } catch (error) {
      console.error(`Error processing docs for ${endpointId}:`, error);
      throw error;
    }
  }
}
