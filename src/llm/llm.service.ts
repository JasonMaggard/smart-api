import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { LLMCacheService } from './cache/llm-cache.service';
import { buildDocPrompt } from './prompts/doc-generation.prompt';

export interface EndpointMetadata {
  path: string;
  method: string;
  parameters?: Record<string, any>;
  responseType?: string;
  handlerSource?: string;
}

export interface DocumentationResult {
  description: string;
  parameters?: Record<string, string>;
  examples: {
    curl?: string;
    javascript?: string;
    python?: string;
  };
  tokenCount: number;
  model: string;
}

@Injectable()
export class LLMService {
  private client: Anthropic;

  constructor(private configService: ConfigService, private cacheService: LLMCacheService) {
    this.client = new Anthropic({
      apiKey: this.configService.get<string>('ANTHROPIC_API_KEY'),
    });
  }

  /**
   * Generate documentation for an endpoint using Claude
   */
  async generateDocumentation(endpoint: EndpointMetadata): Promise<DocumentationResult> {
    const cacheKey = this.cacheService.getCacheKey(endpoint.method, endpoint.path);
    const model = this.configService.get<string>('MODEL');
    if (!model) {
      throw new Error('MODEL not configured');
    }
    

    // Check cache first
    const cached = await this.cacheService.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    // Build prompt
    const prompt = buildDocPrompt({ path: endpoint.path, method: endpoint.method, parameters: endpoint.parameters, responseType: endpoint.responseType, handlerSource: endpoint.handlerSource });

    try {
      const message = await this.client.messages.create({
        model: model,
        max_tokens: 1024,
        messages: [
          {
            role: 'user',
            content: prompt,
          },
        ],
      });

      // Parse response
      const responseText = message.content[0].type === 'text' ? message.content[0].text : '';
      const result: DocumentationResult = {
        description: responseText,
        examples: {},
        tokenCount: message.usage.input_tokens + message.usage.output_tokens,
        model: model,
      };

      // Cache result for 24 hours
      await this.cacheService.set(cacheKey, JSON.stringify(result), 86400);

      return result;
    } catch (error) {
      console.error('Error calling Anthropic API:', error);
      throw new Error(`Failed to generate documentation: ${error.message}`);
    }
  }

  /**
   * Build prompt for documentation generation
   */
  // kept for backwards-compat / tests if needed
  private buildPrompt(endpoint: EndpointMetadata): string {
    return buildDocPrompt({ path: endpoint.path, method: endpoint.method, parameters: endpoint.parameters, responseType: endpoint.responseType });
  }
}
