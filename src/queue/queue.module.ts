import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { DocumentationProcessor } from './processors/documentation.processor';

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
  ],
  providers: [DocumentationProcessor],
  exports: [BullModule],
})
export class QueueModule {}
