import type { CachePort } from "@workspace/cache"

import type {
  RateLimitCheckInput,
  RateLimitCheckResult,
  RateLimitPort,
} from "../port"

export class CacheRateLimitAdapter implements RateLimitPort {
  constructor(private readonly cache: CachePort) {}

  async check(input: RateLimitCheckInput): Promise<RateLimitCheckResult> {
    const count = await this.cache.incr(`rl:${input.key}`, {
      ex: input.windowSec,
    })
    const resetAt = Date.now() + input.windowSec * 1000
    const allowed = count <= input.limit
    return {
      allowed,
      remaining: Math.max(0, input.limit - count),
      resetAt,
    }
  }
}
