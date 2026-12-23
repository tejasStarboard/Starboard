import { describe, expect, test } from "vite-plus/test"

import { searchAllBatches } from "@/rates/fcl/batches"
import type { FclRateOffer, FclRateSearchResult } from "@/rates/fcl/types"

function sailing(departure: string): FclRateOffer {
  return { offerId: departure, dates: { departure } } as FclRateOffer
}

/** A carrier with one sailing per batch, two weeks apart. */
function carrier(departures: string[]) {
  const asked: number[] = []
  async function search(weekOffset: number): Promise<FclRateSearchResult> {
    asked.push(weekOffset)
    const index = weekOffset / 2
    const departure = departures[index]
    if (!departure) throw new Error("No.")
    const more = index < departures.length - 1
    return {
      offers: [sailing(departure)],
      loadMore: more,
      nextWeekOffset: more ? weekOffset + 2 : null,
    }
  }
  return { search, asked }
}

const DATES = ["2027-01-01", "2027-01-15", "2027-01-29"]

describe("searchAllBatches", () => {
  test("asks until the carrier has no more", async () => {
    const { search, asked } = carrier(DATES)
    const offers = await searchAllBatches(search, "2027-03-01")
    expect(asked).toEqual([0, 2, 4])
    expect(offers).toHaveLength(3)
  })

  test("stops once a sailing leaves after the range", async () => {
    const { search, asked } = carrier(DATES)
    await searchAllBatches(search, "2027-01-10")
    expect(asked).toEqual([0, 2])
  })

  test("keeps what it has when a later batch fails", async () => {
    let calls = 0
    const offers = await searchAllBatches(async () => {
      calls += 1
      if (calls > 1) throw new Error("No.")
      return {
        offers: [sailing("2027-01-01")],
        loadMore: true,
        nextWeekOffset: 2,
      }
    }, "2027-03-01")
    expect(offers).toHaveLength(1)
  })
})
