import { Module, forwardRef } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { DocumentationProcessor } from './processors/documentation.processor';
import { DocsModule } from '../docs/docs.module';
import { LLMModule } from '../llm/llm.module';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'documentation',
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
        removeOnComplete: true,
      },
    }),
    forwardRef(() => DocsModule),
    LLMModule,
  ],
  providers: [DocumentationProcessor],
  exports: [BullModule],
})
export class QueueModule {}
