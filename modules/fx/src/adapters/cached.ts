import { MemoryCacheAdapter, type CachePort } from "@workspace/cache"
import type { CacheValue } from "@workspace/cache"

import {
  BaseFxAdapter,
  type FxBaseOptions,
  type NormalizedFxQuery,
} from "../base-adapter"
import { FxError } from "../errors"
import type { FxCurrency, FxRatesPort, FxRateTable } from "../port"

export type CachedFxOptions = FxBaseOptions & {
  /** Shared by all servers when backed by Redis. In-memory when omitted. */
  cache?: CachePort
  /** How often rates are fetched again. */
  refreshSeconds?: number
  /** How long the last rates stay usable while the source is down. */
  keepSeconds?: number
}

const RETRY_SECONDS = 5 * 60

/**
 * Keeps one list of rates per base currency in the cache. The first server to
 * write a list wins, so every server reads the same numbers until it expires.
 */
export class CachedFxAdapter extends BaseFxAdapter {
  readonly #pending = new Map<string, Promise<unknown>>()
  readonly #cache: CachePort
  readonly #refreshSeconds: number
  readonly #keepSeconds: number

  constructor(
    private readonly source: FxRatesPort,
    options: CachedFxOptions = {}
  ) {
    super(options)
    this.#cache = options.cache ?? new MemoryCacheAdapter()
    this.#refreshSeconds = options.refreshSeconds ?? 60 * 60
    this.#keepSeconds = options.keepSeconds ?? 7 * 24 * 60 * 60
  }

  protected async fetchRates(
    query: NormalizedFxQuery
  ): Promise<FxRateTable["rates"]> {
    const { base, date, currencies } = query
    const rates = await this.#shared<FxRateTable["rates"]>(
      `rates:${base}:${date ?? "latest"}`,
      async () => (await this.source.getAllRates(base, date)).rates
    )
    if (currencies.length === 0) return rates
    return Object.fromEntries(
      currencies.flatMap((code) =>
        rates[code] ? [[code, rates[code]] as const] : []
      )
    )
  }

  listCurrencies(): Promise<FxCurrency[]> {
    return this.#shared("currencies", () => this.source.listCurrencies())
  }

  /** Calls made at the same moment on this server share one lookup. */
  #shared<T>(key: string, load: () => Promise<T>): Promise<T> {
    const pending = this.#pending.get(key)
    if (pending) return pending as Promise<T>

    const next = this.#readThrough(`fx:v2:${key}`, load).finally(() =>
      this.#pending.delete(key)
    )
    this.#pending.set(key, next)
    return next
  }

  async #readThrough<T>(key: string, load: () => Promise<T>): Promise<T> {
    const lastKey = `${key}:last`
    const cached = await this.#read<T>(key)
    if (cached !== null) return cached

    let value: T
    try {
      value = await load()
    } catch (error) {
      if (!(error instanceof FxError && error.code === "unavailable")) {
        throw error
      }
      const last = await this.#read<T>(lastKey)
      if (last === null) throw error
      // Serve the last rates for a while instead of retrying on every call.
      return this.#write(key, last, RETRY_SECONDS)
    }

    const winner = await this.#write(key, value, this.#refreshSeconds)
    try {
      await this.#cache.set(lastKey, winner as CacheValue, {
        ex: this.#keepSeconds,
      })
    } catch {
      // The rates are still good; only the fallback copy is missing.
    }
    return winner
  }

  /** A cache outage must not stop rates from being fetched. */
  async #read<T>(key: string): Promise<T | null> {
    try {
      return (await this.#cache.get(key)) as T | null
    } catch {
      return null
    }
  }

  /** Returns what the cache holds, which is another server's value if it won. */
  async #write<T>(key: string, value: T, seconds: number): Promise<T> {
    try {
      const wrote = await this.#cache.setIfAbsent(key, value as CacheValue, {
        ex: seconds,
      })
      return wrote ? value : ((await this.#read<T>(key)) ?? value)
    } catch {
      return value
    }
  }
}
