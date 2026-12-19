import { describe, expect, test } from "vite-plus/test"

import { PATHOLOGY_PACK_CATALOG, PATHOLOGY_PACK_ID } from "./pack-catalog"

describe("pathology pack catalog", () => {
  test("ships the pathology pack id and desk/pdf layouts", () => {
    expect(PATHOLOGY_PACK_CATALOG.id).toBe(PATHOLOGY_PACK_ID)
    expect(PATHOLOGY_PACK_CATALOG.layouts.map((layout) => layout.kind)).toEqual(
      ["desk", "pdf"]
    )
  })

  test("includes client, test, panel, surcharge, and terms", () => {
    expect(PATHOLOGY_PACK_CATALOG.objects.map((object) => object.key)).toEqual([
      "client",
      "test",
      "panel",
      "specimen",
      "rateList",
      "surcharge",
      "caseEstimate",
      "terms",
    ])
  })
})
