import { describe, expect, test } from "vite-plus/test"

import {
  QUOTE_SHORT_ID_ALPHABET,
  QUOTE_SHORT_ID_LENGTH,
  generateQuoteShortId,
  isQuoteShortId,
} from "./short-id"

describe("isQuoteShortId", () => {
  test("accepts examples like ZWE6FM / 7Q8P4T", () => {
    for (const id of ["ZWE6FM", "7Q8P4T", "V027AH", "5PUIMH"]) {
      expect(isQuoteShortId(id)).toBe(true)
    }
  })

  test("rejects wrong length, lowercase, or punctuation", () => {
    expect(isQuoteShortId("")).toBe(false)
    expect(isQuoteShortId("ZWE6F")).toBe(false)
    expect(isQuoteShortId("ZWE6FMM")).toBe(false)
    expect(isQuoteShortId("zwe6fm")).toBe(false)
    expect(isQuoteShortId("ZWE6F!")).toBe(false)
  })
})

describe("generateQuoteShortId", () => {
  test("returns 6 uppercase alphanumeric chars", () => {
    const id = generateQuoteShortId(
      () => new Uint8Array([0, 1, 25, 26, 35, 10])
    )
    expect(id).toHaveLength(QUOTE_SHORT_ID_LENGTH)
    expect(isQuoteShortId(id)).toBe(true)
    expect(id).toBe(
      [
        QUOTE_SHORT_ID_ALPHABET[0],
        QUOTE_SHORT_ID_ALPHABET[1],
        QUOTE_SHORT_ID_ALPHABET[25],
        QUOTE_SHORT_ID_ALPHABET[26],
        QUOTE_SHORT_ID_ALPHABET[35],
        QUOTE_SHORT_ID_ALPHABET[10],
      ].join("")
    )
  })

  test("default generator produces valid ids", () => {
    for (let i = 0; i < 20; i++) {
      expect(isQuoteShortId(generateQuoteShortId())).toBe(true)
    }
  })
})
