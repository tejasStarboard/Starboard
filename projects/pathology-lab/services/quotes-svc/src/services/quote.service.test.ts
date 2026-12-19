import { describe, expect, test } from "vite-plus/test"

import { QuoteService } from "./quote.service"

describe("pathology quote catalog lines", () => {
  const service = new QuoteService({} as never)

  test("seeds a STAT surcharge from the catalog", () => {
    const line = service.catalogLine("surcharge", "stat", "walk_in")
    expect(line.name).toBe("STAT fee")
    expect(line.sellAmount).toBe(40)
  })

  test("applies the referral rate list to a CBC test", () => {
    const line = service.catalogLine("test", "cbc", "referral")
    expect(line.sellAmount).toBe(22.5)
  })

  test("rejects an unknown test", () => {
    expect(() => service.catalogLine("test", "missing", "walk_in")).toThrow(
      "Unknown catalog item"
    )
  })
})
