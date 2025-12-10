import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocsService } from './docs.service';
import { ReflectionService } from './reflection.service';
import { DocsController } from './docs.controller';
import { Documentation } from './entities/documentation.entity';
import { DiscoveryModule } from '@nestjs/core';
import { LLMModule } from '../llm/llm.module';
import { QueueModule } from '../queue/queue.module';

@Module({
  imports: [TypeOrmModule.forFeature([Documentation]), DiscoveryModule, LLMModule, forwardRef(() => QueueModule)],
  controllers: [DocsController],
  providers: [DocsService, ReflectionService],
  exports: [DocsService, ReflectionService],
})
export class DocsModule {}
