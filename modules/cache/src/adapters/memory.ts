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

  async setIfAbsent(
    key: string,
    value: CacheValue,
    opts?: { ex?: number }
  ): Promise<boolean> {
    const hit = this.#store.get(key)
    if (hit && !(hit.expiresAt && Date.now() > hit.expiresAt)) return false
    await this.set(key, value, opts)
    return true
  }

  async del(key: string): Promise<void> {
    this.#store.delete(key)
  }

  async incr(key: string, opts?: { ex?: number }): Promise<number> {
    const hit = this.#store.get(key)
    if (hit?.expiresAt && Date.now() > hit.expiresAt) {
      this.#store.delete(key)
    }
    const current = this.#store.get(key)
    const next =
      typeof current?.value === "number"
        ? current.value + 1
        : typeof current?.value === "string" &&
            Number.isFinite(Number(current.value))
          ? Number(current.value) + 1
          : 1
    this.#store.set(key, {
      value: next,
      expiresAt:
        current?.expiresAt ??
        (opts?.ex ? Date.now() + opts.ex * 1000 : undefined),
    })
    return next
  }
}
