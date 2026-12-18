import { InjectionToken } from "@workspace/module-kit"

export type RateLimitCheckInput = {
  key: string
  limit: number
  windowSec: number
}

export type RateLimitCheckResult = {
  allowed: boolean
  remaining: number
  resetAt: number
}

export interface RateLimitPort {
  check(input: RateLimitCheckInput): Promise<RateLimitCheckResult>
}

export const RateLimitToken = new InjectionToken<RateLimitPort>("RateLimitPort")
