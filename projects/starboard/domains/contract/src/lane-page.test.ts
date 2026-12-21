import { describe, expect, test } from "vite-plus/test"

import type { FreightContractRate } from "./details"
import { pageContractLanes, pageIndexForLane } from "./lane-page"

function lane(
  id: string,
  origin: string,
  destination: string,
  buyAmount: string,
  transitDaysMin: number | null
): FreightContractRate {
  return {
    id,
    origin,
    destination,
    viaPorts: [],
    transitDaysMin,
    transitDaysMax: transitDaysMin,
    isActive: true,
    equipment: [
      {
        equipmentType: "40HC",
        currency: "USD",
        buyAmount,
        calcMethod: "per_unit",
      },
    ],
    charges: [],
  }
}

const rates = [
  lane("a", "Yantian", "Long Beach", "2400", 18),
  lane("b", "Shanghai", "Los Angeles", "1800", 16),
  lane("c", "Ningbo", "Oakland", "2100", 20),
]

describe("pageContractLanes", () => {
  test("returns a slice with the full total", () => {
    const page = pageContractLanes(rates, { limit: 2, offset: 0 })
    expect(page.total).toBe(3)
    expect(page.items.map((rate) => rate.id)).toEqual(["a", "b"])
  })

  test("sorts by origin, destination, buy, and transit", () => {
    expect(
      pageContractLanes(rates, {
        limit: 10,
        offset: 0,
        sort: "origin",
      }).items.map((rate) => rate.id)
    ).toEqual(["c", "b", "a"])
    expect(
      pageContractLanes(rates, {
        limit: 10,
        offset: 0,
        sort: "destination",
      }).items.map((rate) => rate.id)
    ).toEqual(["a", "b", "c"])
    expect(
      pageContractLanes(rates, {
        limit: 10,
        offset: 0,
        sort: "buy",
      }).items.map((rate) => rate.id)
    ).toEqual(["b", "c", "a"])
    expect(
      pageContractLanes(rates, {
        limit: 10,
        offset: 0,
        sort: "transit",
        dir: "desc",
      }).items.map((rate) => rate.id)
    ).toEqual(["c", "a", "b"])
  })

  test("finds the page that contains a lane", () => {
    expect(pageIndexForLane(rates, "c", { limit: 2 })).toBe(1)
  })
})
