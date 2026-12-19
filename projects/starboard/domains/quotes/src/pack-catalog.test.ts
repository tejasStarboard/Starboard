import { describe, expect, test } from "vite-plus/test"

import { FREIGHT_PACK_CATALOG, FREIGHT_PACK_ID } from "./pack-catalog"

describe("freight pack catalog", () => {
  test("ships the freight pack id and desk/pdf layouts", () => {
    expect(FREIGHT_PACK_CATALOG.id).toBe(FREIGHT_PACK_ID)
    expect(FREIGHT_PACK_CATALOG.layouts.map((layout) => layout.kind)).toEqual([
      "desk",
      "pdf",
    ])
  })

  test("includes shipment, routing, cargo, equipment, charge, and accessorial", () => {
    expect(FREIGHT_PACK_CATALOG.objects.map((object) => object.key)).toEqual([
      "quote",
      "routing",
      "cargo",
      "equipment",
      "charge",
      "accessorial",
    ])
  })

  test("marks routing mode and ports as filterable", () => {
    const routing = FREIGHT_PACK_CATALOG.objects.find(
      (object) => object.key === "routing"
    )
    const filterable = routing?.fields
      .filter((field) => field.filterable)
      .map((field) => field.key)
    expect(filterable).toEqual(["mode", "origin", "destination", "pol", "pod"])
  })
})
