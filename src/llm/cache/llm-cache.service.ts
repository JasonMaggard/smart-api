import { Injectable } from '@nestjs/common';

export interface CacheEntry {
  value: string;
  expiresAt: number;
}

@Injectable()
export class LLMCacheService {
  private cache: Map<string, CacheEntry> = new Map();

  async get(key: string): Promise<string | null> {
    const entry = this.cache.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return entry.value;
  }

  async set(key: string, value: string, ttlSeconds: number = 86400): Promise<void> {
    const expiresAt = Date.now() + ttlSeconds * 1000;
    this.cache.set(key, { value, expiresAt });
  }

  async delete(key: string): Promise<void> {
    this.cache.delete(key);
  }

  async clear(): Promise<void> {
    this.cache.clear();
  }

  getCacheKey(method: string, path: string, version: string = '1'): string {
    return `docs:${method}:${path}:v${version}`;
  }
}
