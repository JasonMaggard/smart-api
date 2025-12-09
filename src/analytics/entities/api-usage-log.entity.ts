import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('api_usage_logs')
@Index(['endpoint_path', 'http_method'])
@Index(['created_at'])
export class ApiUsageLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255, nullable: false })
  endpoint_path: string;

  @Column({ type: 'varchar', length: 10, nullable: false })
  http_method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

  @Column({ type: 'jsonb', nullable: true })
  params_used: Record<string, any>;

  @Column({ type: 'integer', nullable: true })
  response_time_ms: number;

  @Column({ type: 'integer', nullable: true })
  status_code: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  user_agent: string;

  @Column({ type: 'varchar', length: 45, nullable: true })
  ip_address: string;

  @CreateDateColumn()
  created_at: Date;
}
