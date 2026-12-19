import { describe, expect, test } from "vite-plus/test"

import {
  cargoDetailsFromWrite,
  emptyLaneDetails,
  emptyLegDetails,
  laneDetailsFromWrite,
  legDetailsFromWrite,
  quoteDetailsFromHeader,
} from "./quote-details-write"

describe("quote details mapping", () => {
  test("maps quote header fields", () => {
    expect(
      quoteDetailsFromHeader({ incoterm: "FOB", commodity: " Coffee " })
    ).toEqual({ incoterm: "FOB", commodity: "Coffee" })
  })

  test("rejects an unknown incoterm", () => {
    expect(() => quoteDetailsFromHeader({ incoterm: "DAT" })).toThrow()
  })

  test("maps lane via ports", () => {
    expect(
      laneDetailsFromWrite({
        originViaCode: "INNSA",
        destinationViaCode: "NLRTM",
      })
    ).toEqual({
      originCountry: null,
      originViaName: null,
      originViaCode: "INNSA",
      originViaCountry: null,
      destinationCountry: null,
      destinationViaName: null,
      destinationViaCode: "NLRTM",
      destinationViaCountry: null,
    })
  })

  test("maps cargo and nested leg extras", () => {
    expect(
      cargoDetailsFromWrite({
        cargoType: "container",
        containerType: "40HC",
        pieces: 1,
        isHazmat: false,
      })
    ).toMatchObject({
      cargoType: "container",
      containerType: "40HC",
      pieces: 1,
      isHazmat: false,
    })

    expect(
      legDetailsFromWrite({
        serviceType: "fcl",
        fcl: { containerType: "40HC", containerQty: 2 },
      })
    ).toMatchObject({
      serviceType: "fcl",
      inScope: true,
      fcl: { containerType: "40HC", containerQty: 2 },
      air: null,
      cartage: null,
    })
  })

  test("empty draft lane and leg details are valid objects", () => {
    expect(emptyLaneDetails.originViaCode).toBeNull()
    expect(emptyLegDetails).toMatchObject({
      serviceType: null,
      inScope: true,
      isRateAlternative: false,
      fcl: null,
    })
  })
})
