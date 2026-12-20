import { describe, expect, it } from "vite-plus/test"

import {
  FREIGHT_BOOKING_PACK_CATALOG,
  FREIGHT_BOOKING_PACK_ID,
} from "./pack-catalog"

describe("freight booking pack", () => {
  it("names the freight booking objects", () => {
    expect(FREIGHT_BOOKING_PACK_CATALOG.id).toBe(FREIGHT_BOOKING_PACK_ID)
    expect(
      FREIGHT_BOOKING_PACK_CATALOG.objects.map((object) => object.key)
    ).toEqual(["booking", "cargo", "carrier"])
    expect(
      FREIGHT_BOOKING_PACK_CATALOG.objects
        .find((object) => object.key === "booking")
        ?.fields.map((field) => field.key)
    ).toEqual(["mode", "carrierSlug", "externalBookingId", "externalQuoteId"])
  })
})
