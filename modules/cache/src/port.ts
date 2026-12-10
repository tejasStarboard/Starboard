import { InjectionToken, type JsonValue } from "@workspace/module-kit"

/** Values that survive Redis / JSON round-trips. */
export type CacheValue = JsonValue

export interface CachePort {
  get<T extends CacheValue = string>(key: string): Promise<T | null>
  set(key: string, value: CacheValue, opts?: { ex?: number }): Promise<void>
  del(key: string): Promise<void>
}

export const CacheToken = new InjectionToken<CachePort>("CachePort")
