import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { LLMCacheService } from './cache/llm-cache.service';

export interface EndpointMetadata {
  path: string;
  method: string;
  parameters?: Record<string, any>;
  responseType?: string;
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

    // Check cache first
    const cached = await this.cacheService.get(cacheKey);
    if (cached) {
      return JSON.parse(cached);
    }

    // Build prompt
    const prompt = this.buildPrompt(endpoint);

    try {
      const message = await this.client.messages.create({
        model: 'claude-3-5-sonnet-20241022',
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
        model: 'claude-3-5-sonnet-20241022',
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
  private buildPrompt(endpoint: EndpointMetadata): string {
    return `Generate API documentation for this endpoint in JSON format:

Path: ${endpoint.path}
Method: ${endpoint.method}
Parameters: ${JSON.stringify(endpoint.parameters || {})}
Response Type: ${endpoint.responseType || 'unknown'}

Provide:
1. A clear, concise description (2-3 sentences)
2. Parameter explanations (if any)
3. Usage notes and important details
4. Example request/response

Format your response as valid JSON with these fields:
- description: string
- parameters: object (optional, field names as keys, descriptions as values)
- usageNotes: string (optional)
- exampleRequest: string (optional)
- exampleResponse: string (optional)

Return ONLY valid JSON, no markdown formatting.`;
  }
}
