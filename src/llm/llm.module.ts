import { Module } from '@nestjs/common';
import { LLMService } from './llm.service';
import { LLMCacheService } from './cache/llm-cache.service';

@Module({
  providers: [LLMService, LLMCacheService],
  exports: [LLMService, LLMCacheService],
})
export class LLMModule {}
