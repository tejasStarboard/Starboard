import { describe, expect, test } from "vite-plus/test"

import { formatDocumentNumber, parseDocumentSeq } from "./numbering"

describe("formatDocumentNumber", () => {
  test("pads sequence to 4 digits with kind and year", () => {
    expect(formatDocumentNumber("RFQ", 1, 2026)).toBe("RFQ-2026-0001")
    expect(formatDocumentNumber("Q", 42, 2026)).toBe("Q-2026-0042")
    expect(formatDocumentNumber("Q", 12345, 2026)).toBe("Q-2026-12345")
  })

  test("defaults year to current UTC year", () => {
    const year = new Date().getUTCFullYear()
    expect(formatDocumentNumber("Q", 7)).toBe(`Q-${year}-0007`)
  })
})

describe("parseDocumentSeq", () => {
  test("extracts sequence from RFQ/Q numbers", () => {
    expect(parseDocumentSeq("RFQ-2026-0001")).toBe(1)
    expect(parseDocumentSeq("Q-2025-0042")).toBe(42)
    expect(parseDocumentSeq("Q-2026-12345")).toBe(12345)
  })

  test("rejects blank, wrong kind, or malformed numbers", () => {
    expect(parseDocumentSeq("")).toBeNull()
    expect(parseDocumentSeq("QUOTE-2026-0001")).toBeNull()
    expect(parseDocumentSeq("Q-26-0001")).toBeNull()
    expect(parseDocumentSeq("Q-2026-")).toBeNull()
    expect(parseDocumentSeq("customer-series-9")).toBeNull()
  })
})
