import { describe, expect, test } from "vite-plus/test"

import { defaultQuoteValidityPeriod } from "./validity"

function ymd(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

describe("defaultQuoteValidityPeriod", () => {
  test("8th → 15th of the same month", () => {
    const { validFrom, validTo } = defaultQuoteValidityPeriod(
      new Date(2026, 2, 8)
    )
    expect(ymd(validFrom)).toBe("2026-03-08")
    expect(ymd(validTo)).toBe("2026-03-15")
  })

  test("11th → month-end because 15th is under 5 days away", () => {
    const { validFrom, validTo } = defaultQuoteValidityPeriod(
      new Date(2026, 2, 11)
    )
    expect(ymd(validFrom)).toBe("2026-03-11")
    expect(ymd(validTo)).toBe("2026-03-31")
  })

  test("10th → 15th (exactly 5 days)", () => {
    const { validFrom, validTo } = defaultQuoteValidityPeriod(
      new Date(2026, 5, 10)
    )
    expect(ymd(validFrom)).toBe("2026-06-10")
    expect(ymd(validTo)).toBe("2026-06-15")
  })

  test("late month rolls to next month 15th when month-end is too soon", () => {
    const { validFrom, validTo } = defaultQuoteValidityPeriod(
      new Date(2026, 0, 28)
    )
    expect(ymd(validFrom)).toBe("2026-01-28")
    expect(ymd(validTo)).toBe("2026-02-15")
  })

  test("30-day month uses the 30th as month-end", () => {
    const { validFrom, validTo } = defaultQuoteValidityPeriod(
      new Date(2026, 3, 12)
    )
    expect(ymd(validFrom)).toBe("2026-04-12")
    expect(ymd(validTo)).toBe("2026-04-30")
  })
})
