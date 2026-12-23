import { describe, expect, test } from "vite-plus/test"

import {
  addedRateKeys,
  rateDedupKey,
  savedRateDedupKey,
} from "./rate-dedup-key"

const live = {
  id: "one:offering-1",
  carrierName: "ONE",
  productName: "ONE Quote",
  vesselName: "ONE TRUST",
  voyageNumber: "123W",
  departure: "2026-12-28",
  arrival: "2027-01-20",
  transitDays: 23,
  viaPorts: ["Singapore"],
  charges: [],
  total: 1000,
}

describe("rateDedupKey", () => {
  test("keeps a contract rate and a spot rate apart when their ids match", () => {
    expect(rateDedupKey({ id: "same", source: "rate" })).toBe("rate:same")
    expect(rateDedupKey({ id: "same", source: "network" })).toBe("network:same")
  })

  test("gives one live sailing the same key when the offering id changes", () => {
    const offer = {
      id: "one:offering-1",
      source: "network" as const,
      live,
    }
    expect(rateDedupKey(offer)).toBe(
      rateDedupKey({
        ...offer,
        id: "one:offering-2",
        live: { ...live, id: "one:offering-2" },
      })
    )
  })
})

describe("savedRateDedupKey", () => {
  test("strips a trailing offering id from a previously saved live key", () => {
    const current = rateDedupKey({
      id: "one:offering-2",
      source: "network",
      live,
    })
    expect(savedRateDedupKey(`${current}\u001fone:offering-1`)).toBe(current)
    expect(savedRateDedupKey(current)).toBe(current)
    expect(savedRateDedupKey("rate:contract-1")).toBe("rate:contract-1")
  })
})

describe("addedRateKeys", () => {
  test("collects keys already on the quote", () => {
    expect([
      ...addedRateKeys([{ dedupKey: "rate:a" }, { dedupKey: null }]),
    ]).toEqual(["rate:a"])
  })

  test("matches a saved live key that still carries the old offering id", () => {
    const current = rateDedupKey({
      id: "one:offering-2",
      source: "network",
      live,
    })
    expect(
      addedRateKeys([{ dedupKey: `${current}\u001fone:offering-1` }]).has(
        current
      )
    ).toBe(true)
  })
})
