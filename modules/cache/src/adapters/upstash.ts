import { Redis } from "@upstash/redis"

import type { CachePort, CacheValue } from "../port"

export type UpstashCacheOptions = {
  url: string
  token: string
}

/** Narrow Redis surface so tests can inject a fake client (DIP). */
export type UpstashRedisClient = Pick<
  Redis,
  "get" | "set" | "del" | "incr" | "expire"
>

export class UpstashCacheAdapter implements CachePort {
  constructor(private readonly redis: UpstashRedisClient) {}

  static fromOptions(options: UpstashCacheOptions): UpstashCacheAdapter {
    return new UpstashCacheAdapter(
      new Redis({ url: options.url, token: options.token })
    )
  }

  get<T extends CacheValue = string>(key: string): Promise<T | null> {
    return this.redis.get(key)
  }

  async set(
    key: string,
    value: CacheValue,
    opts?: { ex?: number }
  ): Promise<void> {
    if (opts?.ex) {
      await this.redis.set(key, value, { ex: opts.ex })
      return
    }
    await this.redis.set(key, value)
  }

  async setIfAbsent(
    key: string,
    value: CacheValue,
    opts?: { ex?: number }
  ): Promise<boolean> {
    const result = await this.redis.set(
      key,
      value,
      opts?.ex ? { nx: true, ex: opts.ex } : { nx: true }
    )
    return result !== null
  }

  async del(key: string): Promise<void> {
    await this.redis.del(key)
  }

  async incr(key: string, opts?: { ex?: number }): Promise<number> {
    const next = await this.redis.incr(key)
    if (opts?.ex && next === 1) {
      await this.redis.expire(key, opts.ex)
    }
    return next
  }
}
