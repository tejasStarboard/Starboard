import { describe, expect, it } from "vite-plus/test"

import { maerskStartWeek } from "@/rates/maersk/weeks"
import { ooclSearchWindow } from "@/rates/oocl/http"

const NOW = new Date(2026, 11, 24, 13, 0)

describe("maerskStartWeek", () => {
  it("starts from today for a near or past date", () => {
    expect(maerskStartWeek("2026-12-01", NOW)).toBe(0)
    expect(maerskStartWeek("2027-01-06", NOW)).toBe(0)
  })

  it("starts from the batch holding a later date", () => {
    expect(maerskStartWeek("2027-01-07", NOW)).toBe(2)
    expect(maerskStartWeek("2027-01-21", NOW)).toBe(4)
  })

  it("stops at the last week Maersk accepts", () => {
    expect(maerskStartWeek("2027-06-01", NOW)).toBe(4)
  })
})

describe("ooclSearchWindow", () => {
  it("runs from the departure date to eight weeks from today", () => {
    expect(ooclSearchWindow("2027-02-01", NOW)).toEqual({
      startTime: "20270201000000.000",
      endTime: "20270218235959.000",
    })
  })

  it("does not start before today", () => {
    expect(ooclSearchWindow("2026-12-01", NOW)?.startTime).toBe(
      "20261224000000.000"
    )
  })

  it("has no window past eight weeks", () => {
    expect(ooclSearchWindow("2027-02-19", NOW)).toBeNull()
  })
})
