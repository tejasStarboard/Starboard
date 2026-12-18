import { describe, expect, it } from "vite-plus/test"

import {
  looksLikeIata,
  looksLikeUnlocode,
  normalizeAliasKey,
  normalizeCode,
  toAsciiName,
} from "./normalize"

describe("normalize", () => {
  it("folds diacritics", () => {
    expect(toAsciiName("São Paulo")).toBe("Sao Paulo")
    expect(normalizeAliasKey("  São   Paulo ")).toBe("sao paulo")
  })

  it("normalizes codes", () => {
    expect(normalizeCode("us-nyc")).toBe("USNYC")
    expect(looksLikeUnlocode("USNYC")).toBe(true)
    expect(looksLikeIata("JFK")).toBe(true)
    expect(looksLikeIata("USNYC")).toBe(false)
  })
})
