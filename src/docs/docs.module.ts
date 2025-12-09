import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocsService } from './docs.service';
import { ReflectionService } from './reflection.service';
import { DocsController } from './docs.controller';
import { Documentation } from './entities/documentation.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Documentation])],
  controllers: [DocsController],
  providers: [DocsService, ReflectionService],
  exports: [DocsService, ReflectionService],
})
export class DocsModule {}
