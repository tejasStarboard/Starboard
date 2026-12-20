import { describe, expect, test } from "vite-plus/test"

import {
  BOOKING_STATUSES,
  canAmendBooking,
  canCancelBooking,
  canConfirmBooking,
  isBookingStatus,
} from "./status"

describe("booking status", () => {
  test("known statuses only", () => {
    expect(BOOKING_STATUSES).toEqual(["requested", "confirmed", "cancelled"])
    expect(isBookingStatus("requested")).toBe(true)
    expect(isBookingStatus("won")).toBe(false)
  })

  test("confirm is requested only", () => {
    expect(canConfirmBooking("requested")).toBe(true)
    expect(canConfirmBooking("confirmed")).toBe(false)
    expect(canConfirmBooking("cancelled")).toBe(false)
  })

  test("cancel and amend stay open until cancelled", () => {
    expect(canCancelBooking("requested")).toBe(true)
    expect(canCancelBooking("confirmed")).toBe(true)
    expect(canCancelBooking("cancelled")).toBe(false)
    expect(canAmendBooking("requested")).toBe(true)
    expect(canAmendBooking("confirmed")).toBe(true)
    expect(canAmendBooking("cancelled")).toBe(false)
  })
})
