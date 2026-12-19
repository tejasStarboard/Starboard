import { describe, expect, it } from "vite-plus/test"

import { rankGateways } from "./gateways"
import type { LocationHit } from "./types"

function hit(
  partial: Partial<LocationHit> & Pick<LocationHit, "id" | "code">
): LocationHit {
  return {
    iataCode: null,
    kinds: ["airport"],
    name: partial.code,
    nameAscii: partial.code,
    displayName: null,
    city: null,
    countryCode: "US",
    countryName: "United States",
    subdivision: null,
    lat: null,
    lng: null,
    teuMillions: null,
    cargoTonnesMillions: null,
    airportClass: null,
    scheduledService: null,
    placeId: null,
    placeRole: "main",
    ...partial,
  }
}

describe("rankGateways", () => {
  it("prefers closer scheduled large airports", () => {
    const ranked = rankGateways(
      [
        hit({
          id: "1",
          code: "JFK",
          iataCode: "JFK",
          lat: 40.64,
          lng: -73.78,
          airportClass: "large_airport",
          scheduledService: true,
        }),
        hit({
          id: "2",
          code: "HPN",
          iataCode: "HPN",
          lat: 41.07,
          lng: -73.71,
          airportClass: "medium_airport",
          scheduledService: true,
        }),
      ],
      { lat: 40.75, lng: -73.99, limit: 5 }
    )
    expect(ranked[0]?.location.code).toBe("JFK")
    expect(ranked[0]?.distanceKm).toBeGreaterThan(0)
  })

  it("filters by preferKinds", () => {
    const ranked = rankGateways(
      [
        hit({
          id: "1",
          code: "USNYC",
          kinds: ["seaport"],
          lat: 40.68,
          lng: -74.04,
        }),
        hit({
          id: "2",
          code: "JFK",
          kinds: ["airport"],
          lat: 40.64,
          lng: -73.78,
        }),
      ],
      { lat: 40.7, lng: -74.0, preferKinds: ["seaport"] }
    )
    expect(ranked).toHaveLength(1)
    expect(ranked[0]?.location.code).toBe("USNYC")
  })
})
