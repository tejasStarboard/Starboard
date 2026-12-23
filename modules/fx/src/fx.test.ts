import { MemoryCacheAdapter } from "@workspace/cache"
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  test,
  vi,
} from "vite-plus/test"

import { CachedFxAdapter } from "./adapters/cached"
import { FrankfurterFxAdapter } from "./adapters/frankfurter"
import { BaseFxAdapter, type NormalizedFxQuery } from "./base-adapter"
import { mapWithConcurrency } from "./batch"
import { convertToBase, roundMoney } from "./convert"
import { FxError } from "./errors"
import type { FxRateTable } from "./port"
import { fxRateTableSchema } from "./schema"

const date = "2026-12-23"
const fetchedAt = "2026-12-23T14:00:00.000Z"
const table: FxRateTable = {
  base: "USD",
  rates: { CNY: { rate: 6.7, date, fetchedAt } },
}

class FakeFx extends BaseFxAdapter {
  readonly calls: NormalizedFxQuery[] = []
  down = false

  protected async fetchRates(query: NormalizedFxQuery) {
    this.calls.push(query)
    if (this.down) throw new FxError("unavailable", "down")
    const known: Record<string, number> = { CNY: 6.7, EUR: 0.9, JPY: 150 }
    const wanted = query.currencies.length
      ? query.currencies
      : Object.keys(known)
    return Object.fromEntries(
      wanted
        .filter((code) => known[code])
        .map((code) => [code, { rate: known[code]!, date, fetchedAt }])
    )
  }

  async listCurrencies() {
    return [{ code: "USD", name: "US Dollar", symbol: "$" }]
  }
}

function frankfurter(body: unknown, status = 200) {
  const urls: string[] = []
  const adapter = new FrankfurterFxAdapter({
    http: {
      async fetch(input) {
        urls.push(String(input))
        return new Response(JSON.stringify(body), { status })
      },
    },
  })
  return { adapter, urls }
}

describe("money helpers", () => {
  test("converts, and never counts an unknown currency 1:1", () => {
    expect(convertToBase(670, "cny", table)).toBeCloseTo(100)
    expect(() => convertToBase(100, "EUR", table)).toThrow(FxError)
    expect(() => convertToBase(Number.NaN, "USD", table)).toThrow(FxError)
  })

  test("rounds to the currency's decimal places", () => {
    expect(roundMoney(1.005, "USD")).toBe(1.01)
    expect(roundMoney(-1.005, "USD")).toBe(-1.01)
    expect(roundMoney(10.5, "JPY")).toBe(11)
    expect(roundMoney(1.2345, "KWD")).toBe(1.235)
  })

  test("validates a saved rate table", () => {
    expect(fxRateTableSchema.safeParse(table).success).toBe(true)
    expect(fxRateTableSchema.safeParse({ base: "usd" }).success).toBe(false)
    const untimed = { base: "USD", rates: { CNY: { rate: 6.7, date } } }
    expect(fxRateTableSchema.safeParse(untimed).success).toBe(false)
  })
})

describe("shared adapter utilities", () => {
  test("converts many lines with one request and adds them up", async () => {
    const fx = new FakeFx()
    const result = await fx.convertBatch(
      [
        { id: "a", amount: 100, currency: "USD" },
        { id: "b", amount: 670, currency: "CNY" },
        { id: "c", amount: 90, currency: "EUR" },
        { id: "d", amount: 67, currency: "cny" },
      ],
      "usd"
    )

    expect(result.items.map((item) => item.converted)).toEqual([
      100, 100, 100, 10,
    ])
    expect(result.total).toBe(310)
    expect(result.items[0]?.id).toBe("a")
    expect(fx.calls).toEqual([
      { base: "USD", currencies: ["CNY", "EUR"], date: undefined },
    ])
  })

  test("uses manual rates without looking them up", async () => {
    const fx = new FakeFx()
    const result = await fx.convertBatch(
      [{ amount: 800, currency: "XTS" }],
      "USD",
      { overrides: { XTS: 8 }, date }
    )

    expect(result.total).toBe(100)
    expect(result.table.rates.XTS).toEqual({
      rate: 8,
      date,
      fetchedAt: expect.any(String),
      manual: true,
    })
    expect(fx.calls).toEqual([])
  })

  test("reports the rate used for a single amount", async () => {
    const fx = new FakeFx()
    await expect(
      fx.convert({ amount: 670, currency: "CNY" }, "USD")
    ).resolves.toEqual({
      amount: 100,
      currency: "USD",
      rate: 6.7,
      rateDate: date,
    })
  })

  test("needs no request for the base, and rejects a missing rate", async () => {
    const fx = new FakeFx()
    await fx.getRates({ base: "USD", currencies: ["USD"] })
    expect(fx.calls).toEqual([])

    await expect(
      fx.getRates({ base: "USD", currencies: ["CNY", "XTS"] })
    ).rejects.toMatchObject({ code: "unsupported_currency" })
  })

  test("merges queries that share a base and date", async () => {
    const fx = new FakeFx()
    const tables = await fx.getRatesBatch([
      { base: "USD", currencies: ["CNY"] },
      { base: "USD", currencies: ["EUR"] },
      { base: "GBP", currencies: ["JPY"] },
    ])

    expect(tables.map((item) => Object.keys(item.rates))).toEqual([
      ["CNY"],
      ["EUR"],
      ["JPY"],
    ])
    expect(fx.calls.map((call) => call.base)).toEqual(["USD", "GBP"])
  })

  test("limits how many calls run at once", async () => {
    let open = 0
    let most = 0
    const results = await mapWithConcurrency([1, 2, 3, 4, 5], 2, async (n) => {
      most = Math.max(most, ++open)
      await Promise.resolve()
      open -= 1
      return n * 2
    })

    expect(results).toEqual([2, 4, 6, 8, 10])
    expect(most).toBe(2)
  })
})

describe("FrankfurterFxAdapter", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(fetchedAt) })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  test("asks only for currencies that need converting", async () => {
    const { adapter, urls } = frankfurter([{ date, quote: "CNY", rate: 6.7 }])
    const result = await adapter.getRates({
      base: "usd",
      currencies: ["cny", "CNY", "USD"],
    })

    expect(result).toEqual(table)
    expect(urls).toEqual([
      "https://api.frankfurter.dev/v2/rates?base=USD&quotes=CNY",
    ])
  })

  test("leaves out crypto tokens, so every table passes validation", async () => {
    const { adapter } = frankfurter([
      { date, quote: "CNY", rate: 6.7 },
      { date, quote: "USDC", rate: 1 },
    ])
    const all = await adapter.getAllRates("USD")

    expect(all).toEqual(table)
    expect(fxRateTableSchema.safeParse(all).success).toBe(true)
  })

  test("lists currencies", async () => {
    const { adapter } = frankfurter([{ iso_code: "USD", name: "US Dollar" }])
    await expect(adapter.listCurrencies()).resolves.toEqual([
      { code: "USD", name: "US Dollar", symbol: null },
    ])
  })

  test("tells a rejected currency apart from a failing service", async () => {
    const query = { base: "USD", currencies: ["CNY"] }
    await expect(
      frankfurter({ message: "invalid currency" }, 422).adapter.getRates(query)
    ).rejects.toMatchObject({ code: "unsupported_currency" })
    await expect(
      frankfurter({}, 503).adapter.getRates(query)
    ).rejects.toMatchObject({ code: "unavailable" })
  })
})

describe("CachedFxAdapter", () => {
  const query = { base: "USD", currencies: ["CNY"] }
  afterEach(() => {
    vi.useRealTimers()
  })

  test("two servers read the same rates from a shared cache", async () => {
    const cache = new MemoryCacheAdapter()
    const first = new FakeFx()
    const second = new FakeFx()
    const serverA = new CachedFxAdapter(first, { cache })
    const serverB = new CachedFxAdapter(second, { cache })

    await serverA.getRates(query)
    await expect(serverB.getRates(query)).resolves.toEqual(table)
    await serverB.getRates({ base: "USD", currencies: ["EUR"] })

    expect(first.calls).toHaveLength(1)
    expect(second.calls).toHaveLength(0)
  })

  test("refreshes, and serves the last rates while the source is down", async () => {
    vi.useFakeTimers()
    const source = new FakeFx()
    const cached = new CachedFxAdapter(source, { refreshSeconds: 60 })

    await Promise.all([cached.getRates(query), cached.getRates(query)])
    expect(source.calls).toHaveLength(1)

    source.down = true
    vi.advanceTimersByTime(61_000)
    await expect(cached.getRates(query)).resolves.toEqual(table)
    await expect(cached.getRates(query)).resolves.toEqual(table)
    expect(source.calls).toHaveLength(2)

    await expect(
      cached.getRates({ base: "GBP", currencies: ["CNY"] })
    ).rejects.toMatchObject({ code: "unavailable" })
  })
})
