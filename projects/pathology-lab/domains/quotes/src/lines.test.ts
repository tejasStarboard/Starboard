import { describe, expect, test } from "vite-plus/test"

import { applyRateListPrice, lineFromPanel, lineFromTest } from "./lines"

describe("pathology catalog lines", () => {
  test("seeds a CBC line from list price", () => {
    const line = lineFromTest("cbc", "walk_in")
    expect(line?.code).toBe("85025")
    expect(line?.sellAmount).toBe(25)
  })

  test("applies the corporate rate list to a wellness panel", () => {
    expect(applyRateListPrice(110, "corporate")).toBe(93.5)
    const line = lineFromPanel("wellness-panel", "corporate")
    expect(line?.sellAmount).toBe(93.5)
    expect(line?.details.memberTestIds).toEqual([
      "cbc",
      "lipid",
      "hba1c",
      "tsh",
    ])
  })
})
