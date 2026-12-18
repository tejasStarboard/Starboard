import type {
  RateLimitCheckInput,
  RateLimitCheckResult,
  RateLimitPort,
} from "../port"

type Window = { count: number; resetAt: number }

export class MemoryRateLimitAdapter implements RateLimitPort {
  readonly #windows = new Map<string, Window>()

  async check(input: RateLimitCheckInput): Promise<RateLimitCheckResult> {
    const now = Date.now()
    const existing = this.#windows.get(input.key)
    if (!existing || existing.resetAt <= now) {
      const resetAt = now + input.windowSec * 1000
      this.#windows.set(input.key, { count: 1, resetAt })
      return {
        allowed: true,
        remaining: Math.max(0, input.limit - 1),
        resetAt,
      }
    }

    existing.count += 1
    const allowed = existing.count <= input.limit
    return {
      allowed,
      remaining: Math.max(0, input.limit - existing.count),
      resetAt: existing.resetAt,
    }
  }
}
