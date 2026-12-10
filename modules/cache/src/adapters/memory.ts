import type { CachePort, CacheValue } from "../port"

type Entry = { value: CacheValue; expiresAt?: number }

export class MemoryCacheAdapter implements CachePort {
  readonly #store = new Map<string, Entry>()

  async get<T extends CacheValue>(key: string): Promise<T | null> {
    const hit = this.#store.get(key)
    if (!hit) return null
    if (hit.expiresAt && Date.now() > hit.expiresAt) {
      this.#store.delete(key)
      return null
    }
    return hit.value as T
  }

  async set(
    key: string,
    value: CacheValue,
    opts?: { ex?: number }
  ): Promise<void> {
    this.#store.set(key, {
      value,
      expiresAt: opts?.ex ? Date.now() + opts.ex * 1000 : undefined,
    })
  }

  async del(key: string): Promise<void> {
    this.#store.delete(key)
  }
}
