import { InjectionToken, type JsonValue } from "@workspace/module-kit"

/** Values that survive Redis / JSON round-trips. */
export type CacheValue = JsonValue

export interface CachePort {
  get<T extends CacheValue = string>(key: string): Promise<T | null>
  set(key: string, value: CacheValue, opts?: { ex?: number }): Promise<void>
  /** Writes only when the key is missing. Returns whether it wrote. */
  setIfAbsent(
    key: string,
    value: CacheValue,
    opts?: { ex?: number }
  ): Promise<boolean>
  del(key: string): Promise<void>
  /** Atomically increment; sets TTL on first create when `ex` is provided. */
  incr(key: string, opts?: { ex?: number }): Promise<number>
}

export const CacheToken = new InjectionToken<CachePort>("CachePort")
