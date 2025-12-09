import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  Unique,
} from 'typeorm';

@Entity('documentation')
@Unique(['endpoint_path', 'http_method'])
@Index(['endpoint_path', 'http_method'])
export class Documentation {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, nullable: false })
  endpoint_path: string;

  @Column({ type: 'varchar', length: 10, nullable: false })
  http_method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'jsonb', nullable: true })
  parameters: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  response_schema: Record<string, any>;

  @Column({ type: 'jsonb', nullable: true })
  code_examples: {
    curl?: string;
    javascript?: string;
    python?: string;
  };

  @Column({ type: 'varchar', length: 50, nullable: true })
  llm_model: string;

  @Column({ type: 'integer', nullable: true })
  token_count: number;

  @CreateDateColumn()
  generated_at: Date;

  @UpdateDateColumn()
  updated_at: Date;
}
