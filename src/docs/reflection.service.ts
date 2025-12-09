import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Documentation } from './entities/documentation.entity';

export interface EndpointMetadata {
  path: string;
  method: string;
  description?: string;
  parameters?: Record<string, any>;
  responseType?: string;
}

@Injectable()
export class ReflectionService {
  constructor(@InjectRepository(Documentation) private docsRepository: Repository<Documentation>) {}

  /**
   * Extracts endpoint metadata from all controllers in the application.
   * This is a placeholder implementation that can be extended to use
   * ModuleRef and MetadataScanner from @nestjs/core for full introspection.
   */
  extractEndpointMetadata(): EndpointMetadata[] {
    // TODO: Implement with DiscoveryService and MetadataScanner
    // For now, return empty array - will be populated during Phase 2
    return [];
  }

  /**
   * Scans all registered endpoints and their metadata
   */
  async scanAllEndpoints(): Promise<void> {
    const metadata = this.extractEndpointMetadata();
    // Process metadata in Phase 2
    console.log(`Found ${metadata.length} endpoints to document`);
  }
}
