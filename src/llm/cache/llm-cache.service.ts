import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class LLMCacheService implements OnModuleDestroy {
  private memoryCache: Map<string, { value: string; expiresAt: number }> = new Map();
  private redisClient: Redis | null = null;

  constructor(private configService: ConfigService) {
    const host = this.configService.get<string>('REDIS_HOST');
    const port = this.configService.get<number>('REDIS_PORT') || 6379;
    const password = this.configService.get<string>('REDIS_PASSWORD') || undefined;

    if (host) {
      this.redisClient = new Redis({ host, port, password });
      this.redisClient.on('error', (err) => console.warn('Redis error (LLMCacheService):', err.message));
    }
  }

  async get(key: string): Promise<string | null> {
    if (this.redisClient) {
      const v = await this.redisClient.get(key);
      return v;
    }

    const entry = this.memoryCache.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.memoryCache.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, ttlSeconds: number = 86400): Promise<void> {
    if (this.redisClient) {
      await this.redisClient.set(key, value, 'EX', ttlSeconds);
      return;
    }

    const expiresAt = Date.now() + ttlSeconds * 1000;
    this.memoryCache.set(key, { value, expiresAt });
  }

  async delete(key: string): Promise<void> {
    if (this.redisClient) {
      await this.redisClient.del(key);
      return;
    }
    this.memoryCache.delete(key);
  }

  async clear(): Promise<void> {
    if (this.redisClient) {
      const keys = await this.redisClient.keys('docs:*');
      if (keys.length) await this.redisClient.del(...keys);
      return;
    }
    this.memoryCache.clear();
  }

  getCacheKey(method: string, path: string, version: string = '1'): string {
    return `docs:${method}:${path}:v${version}`;
  }

  async onModuleDestroy() {
    if (this.redisClient) {
      try {
        await this.redisClient.quit();
      } catch (e) {
        // ignore
      }
    }
  }
}
