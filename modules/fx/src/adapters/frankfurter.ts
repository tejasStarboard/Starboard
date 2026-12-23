import { FetchHttpClient, type HttpClient } from "@workspace/module-kit"
import { z } from "zod"

import {
  BaseFxAdapter,
  type FxBaseOptions,
  type NormalizedFxQuery,
} from "../base-adapter"
import { FxError } from "../errors"
import type { FxCurrency, FxRateTable } from "../port"

export const FRANKFURTER_URL = "https://api.frankfurter.dev"

const ratesSchema = z.array(
  z.object({
    date: z.string(),
    quote: z.string(),
    rate: z.number().positive(),
  })
)

const currenciesSchema = z.array(
  z.object({
    iso_code: z.string(),
    name: z.string(),
    symbol: z.string().nullish(),
  })
)

export type FrankfurterOptions = FxBaseOptions & {
  baseUrl?: string
  http?: HttpClient
  timeoutMs?: number
}

export class FrankfurterFxAdapter extends BaseFxAdapter {
  readonly #baseUrl: string
  readonly #http: HttpClient
  readonly #timeoutMs: number

  constructor(options: FrankfurterOptions = {}) {
    super(options)
    this.#baseUrl = (options.baseUrl ?? FRANKFURTER_URL).replace(/\/+$/, "")
    this.#http = options.http ?? new FetchHttpClient()
    this.#timeoutMs = options.timeoutMs ?? 8000
  }

  protected async fetchRates(
    query: NormalizedFxQuery
  ): Promise<FxRateTable["rates"]> {
    const url = new URL(`${this.#baseUrl}/v2/rates`)
    url.searchParams.set("base", query.base)
    if (query.currencies.length > 0) {
      url.searchParams.set("quotes", query.currencies.join(","))
    }
    if (query.date) url.searchParams.set("date", query.date)

    const rows = await this.#request(url, ratesSchema)
    const fetchedAt = new Date().toISOString()
    // The full list also carries crypto tokens such as USDC. Only three-letter
    // codes are currencies a charge can be written in.
    return Object.fromEntries(
      rows
        .filter((row) => /^[A-Z]{3}$/.test(row.quote))
        .map((row) => [
          row.quote,
          { rate: row.rate, date: row.date, fetchedAt },
        ])
    )
  }

  async listCurrencies(): Promise<FxCurrency[]> {
    const url = new URL(`${this.#baseUrl}/v2/currencies`)
    const rows = await this.#request(url, currenciesSchema)
    return rows.map((row) => ({
      code: row.iso_code,
      name: row.name,
      symbol: row.symbol ?? null,
    }))
  }

  async #request<T>(url: URL, schema: z.ZodType<T>): Promise<T> {
    let response: Response
    let body: unknown
    try {
      response = await this.#http.fetch(url, {
        signal: AbortSignal.timeout(this.#timeoutMs),
      })
      body = await response.json()
    } catch (cause) {
      throw new FxError("unavailable", "Exchange rates are unavailable", {
        cause,
      })
    }

    // Frankfurter answers 422 for a currency it does not know.
    if (response.status === 422) {
      const message = (body as { message?: unknown } | null)?.message
      throw new FxError(
        "unsupported_currency",
        typeof message === "string" ? message : "Unsupported currency"
      )
    }

    const parsed = schema.safeParse(body)
    if (!response.ok || !parsed.success) {
      throw new FxError(
        "unavailable",
        `Exchange rates are unavailable (${response.status})`
      )
    }
    return parsed.data
  }
}
