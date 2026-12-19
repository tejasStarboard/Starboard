import { describe, expect, test } from "vite-plus/test"

import {
  freightLaneModeDetailsSchema,
  freightQuoteDetailsSchema,
} from "./details-schema"
import type { FreightLaneModeDetails } from "./details"

const emptyLane = {
  originCountry: null,
  originViaName: null,
  originViaCode: null,
  originViaCountry: null,
  destinationCountry: null,
  destinationViaName: null,
  destinationViaCode: null,
  destinationViaCountry: null,
}

function cargo(
  partial: Partial<FreightLaneModeDetails["cargos"][number]> = {}
) {
  return {
    cargoType: null,
    containerType: null,
    pieces: null,
    weightKg: null,
    volumeCbm: null,
    chargeableWeightKg: null,
    isHazmat: false,
    notes: null,
    ...partial,
  }
}

function leg(
  partial: Partial<FreightLaneModeDetails["legs"][number]> = {}
): FreightLaneModeDetails["legs"][number] {
  return {
    serviceType: null,
    inScope: true,
    scopeReason: null,
    originName: null,
    originCode: null,
    originCountry: null,
    destinationName: null,
    destinationCode: null,
    destinationCountry: null,
    carrierNameSnapshot: null,
    vendorNameSnapshot: null,
    vendorCompanyId: null,
    sourceRateId: null,
    transitDaysMin: null,
    transitDaysMax: null,
    rateOptionLabel: null,
    rateOptionKind: null,
    isRateAlternative: false,
    fcl: null,
    air: null,
    cartage: null,
    ...partial,
  }
}

describe("freightQuoteDetailsSchema", () => {
  test("accepts incoterm and commodity", () => {
    expect(
      freightQuoteDetailsSchema.parse({ incoterm: "FOB", commodity: "Coffee" })
    ).toEqual({ incoterm: "FOB", commodity: "Coffee" })
  })
})

describe("freightLaneModeDetailsSchema", () => {
  test("accepts an FCL payload with container extras", () => {
    const payload: FreightLaneModeDetails = {
      mode: "fcl",
      lane: {
        ...emptyLane,
        originViaCode: "INNSA",
        destinationViaCode: "NLRTM",
      },
      cargos: [cargo({ containerType: "40HC", cargoType: "container" })],
      legs: [
        leg({
          serviceType: "fcl",
          fcl: {
            containerType: "40HC",
            containerQty: 2,
            freeDays: 7,
            demurrageNotes: null,
          },
        }),
      ],
    }
    expect(freightLaneModeDetailsSchema.parse(payload).mode).toBe("fcl")
  })

  test("accepts an LCL payload with pieces and volume", () => {
    const payload: FreightLaneModeDetails = {
      mode: "lcl",
      lane: emptyLane,
      cargos: [
        cargo({ pieces: 12, weightKg: "840.0000", volumeCbm: "6.2000" }),
      ],
      legs: [leg({ serviceType: "lcl" })],
    }
    expect(freightLaneModeDetailsSchema.parse(payload).cargos[0]?.pieces).toBe(
      12
    )
  })

  test("accepts an air payload with chargeable weight", () => {
    const payload: FreightLaneModeDetails = {
      mode: "air",
      lane: emptyLane,
      cargos: [cargo({ chargeableWeightKg: "120.5000" })],
      legs: [
        leg({
          serviceType: "air",
          air: {
            airlineCode: "AI",
            flightNumber: "101",
            chargeableWeightKg: "120.5000",
            volumeWeightKg: "98.0000",
            uldType: null,
          },
        }),
      ],
    }
    expect(
      freightLaneModeDetailsSchema.parse(payload).legs[0]?.air?.airlineCode
    ).toBe("AI")
  })

  test("accepts FTL and LTL payloads with cartage extras", () => {
    for (const mode of ["ftl", "ltl"] as const) {
      const payload: FreightLaneModeDetails = {
        mode,
        lane: emptyLane,
        cargos: [cargo({ pieces: 4, weightKg: "1200.0000" })],
        legs: [
          leg({
            serviceType: mode,
            cartage: {
              vehicleType: mode === "ftl" ? "32ft" : "pickup",
              waitingHours: "1.0000",
              distanceKm: "42.0000",
              pickupWindow: "morning",
            },
          }),
        ],
      }
      expect(freightLaneModeDetailsSchema.parse(payload).mode).toBe(mode)
    }
  })

  test("rejects an unknown lane mode", () => {
    expect(() =>
      freightLaneModeDetailsSchema.parse({
        mode: "rail",
        lane: emptyLane,
        cargos: [],
        legs: [],
      })
    ).toThrow()
  })
})
