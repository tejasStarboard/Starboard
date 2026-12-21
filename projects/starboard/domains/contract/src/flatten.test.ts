import { describe, expect, test } from "vite-plus/test"

import type { CatalogItemRecord } from "@workspace/catalog-kernel"

import { readFreightRateContractDetails } from "./details-read"
import { contractToOffers, flattenContractRates } from "./flatten"

const item: CatalogItemRecord = {
  id: "c1",
  orgId: "org",
  packId: "freight",
  kind: "rate_contract",
  name: "SHA-LAX 2026",
  status: "active",
  isActive: true,
  validFrom: "2026-01-01T00:00:00.000Z",
  validTo: "2026-12-31T00:00:00.000Z",
  details: {
    contractNumber: "CTR-1",
    carrierName: "Ocean Line Demo",
    vendorName: null,
    mode: "fcl",
    currency: "USD",
    rates: [
      {
        id: "r1",
        origin: "CNSHA",
        destination: "USLAX",
        transitDaysMin: 14,
        transitDaysMax: 18,
        isActive: true,
        equipment: [
          { equipmentType: "40HC", buyAmount: "1800", calcMethod: "per_unit" },
        ],
        charges: [
          {
            name: "Bunker surcharge",
            kind: "surcharge",
            buyAmount: "120",
            calcMethod: "flat",
            equipmentType: null,
          },
        ],
      },
    ],
  },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
}

describe("flattenContractRates", () => {
  test("emits one row per equipment cost", () => {
    const rows = flattenContractRates(item)
    expect(rows).toHaveLength(1)
    expect(rows[0]?.id).toBe("c1:r1:40HC")
    expect(rows[0]?.buyAmount).toBe("1800")
    expect(rows[0]?.currency).toBe("USD")
  })

  test("uses equipment currency when a lane row overrides the contract", () => {
    const details = readFreightRateContractDetails(item.details)
    const overridden: CatalogItemRecord = {
      ...item,
      details: {
        ...details,
        rates: details.rates.map((rate) => ({
          ...rate,
          equipment: rate.equipment.map((row) => ({
            ...row,
            currency: "EUR",
          })),
        })),
      },
    }
    expect(flattenContractRates(overridden)[0]?.currency).toBe("EUR")
    expect(
      contractToOffers(overridden, {
        origin: "cnsha",
        destination: "uslax",
      })[0]?.currency
    ).toBe("EUR")
  })

  test("maps a matching lane to a quote offer", () => {
    const offers = contractToOffers(item, {
      origin: "cnsha",
      destination: "uslax",
    })
    expect(offers).toHaveLength(1)
    expect(offers[0]?.chargeLines).toHaveLength(2)
    expect(offers[0]?.chargeLines[0]?.isBaseFreight).toBe(true)
  })

  test("skips inactive contracts and inactive lane rates", () => {
    const inactiveContract = { ...item, isActive: false }
    expect(flattenContractRates(inactiveContract)).toHaveLength(0)
    expect(contractToOffers(inactiveContract, {})).toHaveLength(0)

    const details = readFreightRateContractDetails(item.details)
    const inactiveLane: CatalogItemRecord = {
      ...item,
      details: {
        ...details,
        rates: details.rates.map((rate) => ({ ...rate, isActive: false })),
      },
    }
    expect(flattenContractRates(inactiveLane)).toHaveLength(0)
    expect(contractToOffers(inactiveLane, {})).toHaveLength(0)
  })
})
