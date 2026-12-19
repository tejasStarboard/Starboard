import { describe, expect, it } from "vite-plus/test"

import {
  mapAutocompletePrediction,
  mapGeocodeResult,
  mapPlaceDetails,
  placeNameFromFormatted,
} from "./places"

describe("places mappers", () => {
  it("extracts place name from formatted address", () => {
    expect(placeNameFromFormatted("Norval, ON, Canada")).toBe("Norval")
  })

  it("maps autocomplete predictions", () => {
    expect(
      mapAutocompletePrediction({
        place_id: "abc",
        description: "Shanghai, China",
        structured_formatting: {
          main_text: "Shanghai",
          secondary_text: "China",
        },
      })
    ).toEqual({
      placeId: "abc",
      description: "Shanghai, China",
      mainText: "Shanghai",
      secondaryText: "China",
    })
  })

  it("maps place details with locality fallback", () => {
    const mapped = mapPlaceDetails({
      place_id: "p1",
      formatted_address: "410 Duke St W, Kitchener, ON, Canada",
      address_components: [
        { long_name: "410", short_name: "410", types: ["street_number"] },
        {
          long_name: "Duke Street West",
          short_name: "Duke St W",
          types: ["route"],
        },
        {
          long_name: "Kitchener",
          short_name: "Kitchener",
          types: ["locality"],
        },
        {
          long_name: "Ontario",
          short_name: "ON",
          types: ["administrative_area_level_1"],
        },
        { long_name: "Canada", short_name: "CA", types: ["country"] },
        { long_name: "N2H 3Y5", short_name: "N2H 3Y5", types: ["postal_code"] },
      ],
      geometry: { location: { lat: 43.45, lng: -80.49 } },
    })
    expect(mapped.city).toBe("Kitchener")
    expect(mapped.country).toBe("CA")
    expect(mapped.state).toBe("ON")
    expect(mapped.lat).toBe(43.45)
    expect(mapped.lng).toBe(-80.49)
  })

  it("maps geocode results", () => {
    const mapped = mapGeocodeResult({
      place_id: "g1",
      formatted_address: "Shanghai, China",
      partial_match: false,
      address_components: [
        { long_name: "Shanghai", short_name: "Shanghai", types: ["locality"] },
        { long_name: "China", short_name: "CN", types: ["country"] },
      ],
      geometry: {
        location: { lat: 31.23, lng: 121.47 },
        location_type: "APPROXIMATE",
      },
    })
    expect(mapped.countryCode).toBe("CN")
    expect(mapped.city).toBe("Shanghai")
    expect(mapped.locationType).toBe("APPROXIMATE")
  })
})
