import { describe, expect, test } from "vite-plus/test"

import {
  formatIncoterm,
  INCOTERM_NAMES,
  INCOTERM_OPTIONS,
  INCOTERMS,
  isIncoterm,
} from "./incoterms"

describe("isIncoterm", () => {
  test("accepts every listed Incoterm", () => {
    for (const term of INCOTERMS) {
      expect(isIncoterm(term)).toBe(true)
    }
  })

  test("rejects unknown or lowercase values", () => {
    expect(isIncoterm("FOB")).toBe(true)
    expect(isIncoterm("fob")).toBe(false)
    expect(isIncoterm("XXX")).toBe(false)
    expect(isIncoterm("")).toBe(false)
  })
})

describe("INCOTERM_OPTIONS", () => {
  test("covers every code with CODE - Name labels", () => {
    expect(INCOTERM_OPTIONS).toHaveLength(INCOTERMS.length)
    for (const option of INCOTERM_OPTIONS) {
      expect(INCOTERM_NAMES[option.value]).toBeTruthy()
      expect(option.label).toBe(formatIncoterm(option.value))
      expect(option.label).toMatch(/^[A-Z]{3} - .+/)
    }
  })
})
