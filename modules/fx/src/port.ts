import { InjectionToken } from "@workspace/module-kit"

export type FxRate = {
  /** Units of this currency per 1 unit of the table's base. */
  rate: number
  /** Day the rate applies to, `YYYY-MM-DD`. */
  date: string
  /** When the rate was read from the source, as an ISO date and time. */
  fetchedAt: string
  /** Set when a person supplied the rate. */
  manual?: boolean
}

/** Plain JSON, so it can be saved with a record and reused later. */
export type FxRateTable = {
  base: string
  rates: Record<string, FxRate>
}

export type FxRatesQuery = {
  /** Currency that amounts will be converted into. */
  base: string
  /** Currencies that amounts are in. The base may be included. */
  currencies: readonly string[]
  /** `YYYY-MM-DD` for past rates. Latest when omitted. */
  date?: string
}

export type FxCurrency = {
  code: string
  name: string
  symbol: string | null
}

export type FxMoney = {
  amount: number
  currency: string
}

/** Manual rates: units of each currency per 1 unit of the target currency. */
export type FxOverrides = Record<string, number>

export type FxConvertOptions = {
  date?: string
  overrides?: FxOverrides
}

export type FxConversion = {
  amount: number
  currency: string
  /** Units of the source currency per 1 unit of `currency`. */
  rate: number
  /** `null` when no conversion was needed. */
  rateDate: string | null
}

export type FxBatch<T extends FxMoney> = {
  currency: string
  items: Array<T & { converted: number }>
  /** Sum of the rounded `converted` values. */
  total: number
  /** The rates used. Save this to reproduce the numbers. */
  table: FxRateTable
}

export interface FxRatesPort {
  getRates(query: FxRatesQuery): Promise<FxRateTable>
  /** Every currency the source has for `base`. */
  getAllRates(base: string, date?: string): Promise<FxRateTable>
  /** One table per query, in the same order. */
  getRatesBatch(queries: readonly FxRatesQuery[]): Promise<FxRateTable[]>
  listCurrencies(): Promise<FxCurrency[]>
  convert(
    money: FxMoney,
    to: string,
    options?: FxConvertOptions
  ): Promise<FxConversion>
  convertBatch<T extends FxMoney>(
    items: readonly T[],
    to: string,
    options?: FxConvertOptions
  ): Promise<FxBatch<T>>
}

export const FxRatesToken = new InjectionToken<FxRatesPort>("FxRatesPort")
