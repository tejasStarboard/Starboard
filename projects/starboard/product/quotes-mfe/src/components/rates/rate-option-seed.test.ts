import { describe, expect, test } from "vite-plus/test"

import { seedRateOptions } from "@/components/rates/rate-option-seed"
import type { ChargeLine, Leg } from "@/lib/quotes-api"

function line(name: string): ChargeLine {
  return {
    id: "line-1",
    legId: "leg-1",
    sortOrder: 0,
    code: null,
    name,
    kind: "freight",
    currency: "USD",
    buyAmount: "100",
    sellAmount: "100",
    quantity: "1",
    unit: "Per Eq",
    calcMethod: "per_unit",
    isBaseFreight: true,
    includedInTotal: true,
  }
}

function leg(patch: Partial<Leg> = {}): Leg {
  return {
    id: "leg-1",
    sortOrder: 0,
    serviceType: "fcl",
    inScope: true,
    scopeReason: null,
    originName: null,
    originCode: null,
    destinationName: null,
    destinationCode: null,
    carrierNameSnapshot: null,
    vendorNameSnapshot: null,
    vendorCompanyId: null,
    transitDaysMin: null,
    transitDaysMax: null,
    rateOptionLabel: null,
    rateOptionKind: null,
    sourceRateId: null,
    isRateAlternative: false,
    chargeLines: [],
    fcl: null,
    air: null,
    cartage: null,
    ...patch,
  }
}

describe("seedRateOptions", () => {
  test("starts empty when the quote has no charges", () => {
    expect(
      seedRateOptions({
        lines: [],
        legs: [leg()],
        currency: "USD",
      })
    ).toEqual([])
  })

  test("keeps charges that were saved without a rate kind", () => {
    const options = seedRateOptions({
      lines: [line("Ocean freight")],
      legs: [leg({ chargeLines: [line("Ocean freight")] })],
      currency: "USD",
    })
    expect(options).toHaveLength(1)
    expect(options[0]?.kind).toBe("manual")
    expect(options[0]?.lines[0]?.name).toBe("Ocean freight")
  })

  test("keeps a saved manual option", () => {
    const options = seedRateOptions({
      lines: [],
      legs: [
        leg({
          rateOptionLabel: "Manual",
          rateOptionKind: "manual",
        }),
      ],
      currency: "USD",
    })
    expect(options).toHaveLength(1)
    expect(options[0]?.label).toBe("Manual")
  })

  test("restores a saved spot line's container and carrier-rate mark", () => {
    const options = seedRateOptions({
      lines: [],
      legs: [
        leg({
          rateOptionLabel: "Maersk",
          rateOptionKind: "spot",
          chargeLines: [
            {
              ...line("Basic Ocean Freight"),
              containerType: "20GP",
              fromRate: true,
            },
          ],
        }),
      ],
      currency: "USD",
    })
    expect(options[0]?.lines[0]).toMatchObject({
      containerLabel: "20GP",
      source: "rate",
    })
  })

  test("restores the saved rate key", () => {
    const options = seedRateOptions({
      lines: [],
      legs: [
        leg({
          rateOptionLabel: "Maersk",
          rateOptionKind: "spot",
          sourceRateId: "live:Maersk",
        }),
      ],
      currency: "USD",
    })
    expect(options[0]?.dedupKey).toBe("live:Maersk")
  })
})
