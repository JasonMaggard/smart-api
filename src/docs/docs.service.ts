import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Documentation } from './entities/documentation.entity';

@Injectable()
export class DocsService {
  constructor(@InjectRepository(Documentation) private docsRepository: Repository<Documentation>) {}

  async create(data: Partial<Documentation>): Promise<Documentation> {
    const doc = this.docsRepository.create(data);
    return this.docsRepository.save(doc);
  }

  async findByEndpoint(path: string, method: string): Promise<Documentation | null> {
    return this.docsRepository.findOne({
      where: { endpoint_path: path, http_method: method as any },
    });
  }

  async findAll(): Promise<Documentation[]> {
    return this.docsRepository.find();
  }

  async update(id: string, data: Partial<Documentation>): Promise<Documentation | null> {
    await this.docsRepository.update(id, data);
    return this.docsRepository.findOne({ where: { id } });
  }

  async delete(id: string): Promise<void> {
    await this.docsRepository.delete(id);
  }
}
