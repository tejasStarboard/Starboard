import { mapWithConcurrency } from "./batch"
import {
  convertToBase,
  currencyCode,
  roundMoney,
  withOverrides,
} from "./convert"
import { FxError } from "./errors"
import type {
  FxBatch,
  FxConversion,
  FxConvertOptions,
  FxCurrency,
  FxMoney,
  FxRatesPort,
  FxRatesQuery,
  FxRateTable,
} from "./port"

export type FxBaseOptions = {
  /** Requests `getRatesBatch` may have open at once. */
  concurrency?: number
}

/** A query with codes upper-cased, deduplicated, sorted and without the base. */
export type NormalizedFxQuery = {
  base: string
  currencies: string[]
  date?: string
}

function normalize(query: FxRatesQuery): NormalizedFxQuery {
  const base = currencyCode(query.base)
  const currencies = [...new Set(query.currencies.map(currencyCode))]
    .filter((code) => code !== base)
    .sort()
  return { base, currencies, date: query.date }
}

/**
 * Everything that does not depend on where rates come from. A source only
 * implements `fetchRates` and `listCurrencies`.
 */
export abstract class BaseFxAdapter implements FxRatesPort {
  readonly #concurrency: number

  constructor(options: FxBaseOptions = {}) {
    this.#concurrency = options.concurrency ?? 4
  }

  /** An empty `currencies` list asks for every currency. */
  protected abstract fetchRates(
    query: NormalizedFxQuery
  ): Promise<FxRateTable["rates"]>

  abstract listCurrencies(): Promise<FxCurrency[]>

  async getRates(query: FxRatesQuery): Promise<FxRateTable> {
    const wanted = normalize(query)
    const { base, currencies } = wanted
    if (currencies.length === 0) return { base, rates: {} }

    const rates = await this.fetchRates(wanted)
    const missing = currencies.filter((code) => !rates[code])
    if (missing.length > 0) {
      throw new FxError(
        "unsupported_currency",
        `No exchange rate from ${missing.join(", ")} to ${base}`
      )
    }
    return { base, rates }
  }

  async getAllRates(base: string, date?: string): Promise<FxRateTable> {
    const code = currencyCode(base)
    const all = await this.fetchRates({ base: code, currencies: [], date })
    const rates = Object.fromEntries(
      Object.entries(all).filter(([currency]) => currency !== code)
    )
    return { base: code, rates }
  }

  /** Queries with the same base and date share one request. */
  async getRatesBatch(
    queries: readonly FxRatesQuery[]
  ): Promise<FxRateTable[]> {
    const normalized = queries.map(normalize)
    const keyOf = (query: NormalizedFxQuery) =>
      `${query.base}|${query.date ?? "latest"}`

    const groups = new Map<string, NormalizedFxQuery>()
    for (const query of normalized) {
      const group = groups.get(keyOf(query))
      groups.set(keyOf(query), {
        ...query,
        currencies: [...(group?.currencies ?? []), ...query.currencies],
      })
    }

    const tables = new Map(
      await mapWithConcurrency(
        [...groups],
        this.#concurrency,
        async ([key, group]) => [key, await this.getRates(group)] as const
      )
    )

    return normalized.map((query) => {
      const table = tables.get(keyOf(query))!
      return {
        base: query.base,
        rates: Object.fromEntries(
          query.currencies.map((code) => [code, table.rates[code]!])
        ),
      }
    })
  }

  async convert(
    money: FxMoney,
    to: string,
    options: FxConvertOptions = {}
  ): Promise<FxConversion> {
    const { items, table, currency } = await this.convertBatch(
      [money],
      to,
      options
    )
    const entry = table.rates[currencyCode(money.currency)]
    return {
      amount: items[0]!.converted,
      currency,
      rate: entry?.rate ?? 1,
      rateDate: entry?.date ?? null,
    }
  }

  /** Converts every item with one rates request. */
  async convertBatch<T extends FxMoney>(
    items: readonly T[],
    to: string,
    options: FxConvertOptions = {}
  ): Promise<FxBatch<T>> {
    const currency = currencyCode(to)
    const overrides = options.overrides ?? {}
    const manual = new Set(Object.keys(overrides).map(currencyCode))

    // Manual rates are not looked up, so the source need not know them.
    const fetched = await this.getRates({
      base: currency,
      currencies: items
        .map((item) => currencyCode(item.currency))
        .filter((code) => !manual.has(code)),
      date: options.date,
    })
    const table = withOverrides(
      fetched,
      overrides,
      options.date ?? new Date().toISOString().slice(0, 10)
    )

    const converted = items.map((item) => ({
      ...item,
      converted: roundMoney(
        convertToBase(item.amount, item.currency, table),
        currency
      ),
    }))
    const total = converted.reduce((sum, item) => sum + item.converted, 0)

    return {
      currency,
      items: converted,
      total: roundMoney(total, currency),
      table,
    }
  }
}
