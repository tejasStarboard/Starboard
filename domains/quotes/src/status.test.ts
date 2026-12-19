import { describe, expect, test } from "vite-plus/test"

import {
  formatQuoteStatusLabel,
  isQuoteStatus,
  quoteStatusCapabilities,
} from "./status"
import { QUOTE_STATUSES, type QuoteStatus } from "./types"

/** Expected capability matrix — mirrors Starboard status rail. */
const EXPECTED: Record<
  QuoteStatus,
  {
    editable: boolean
    sendable: boolean
    revisable: boolean
    outcome: boolean
    pending: boolean
    final: boolean
    canSetOutcome: boolean
    canCreateBooking: boolean
  }
> = {
  needs_attention: {
    editable: true,
    sendable: false,
    revisable: false,
    outcome: false,
    pending: true,
    final: false,
    canSetOutcome: false,
    canCreateBooking: false,
  },
  draft: {
    editable: true,
    sendable: true,
    revisable: false,
    outcome: false,
    pending: true,
    final: false,
    canSetOutcome: false,
    canCreateBooking: false,
  },
  sourcing: {
    editable: true,
    sendable: false,
    revisable: false,
    outcome: false,
    pending: true,
    final: false,
    canSetOutcome: false,
    canCreateBooking: false,
  },
  ready_to_send: {
    editable: true,
    sendable: true,
    revisable: false,
    outcome: false,
    pending: true,
    final: false,
    canSetOutcome: false,
    canCreateBooking: false,
  },
  sent: {
    editable: false,
    sendable: false,
    revisable: true,
    outcome: false,
    pending: true,
    final: false,
    canSetOutcome: true,
    canCreateBooking: false,
  },
  won: {
    editable: false,
    sendable: false,
    revisable: true,
    outcome: true,
    pending: false,
    final: true,
    canSetOutcome: true,
    canCreateBooking: true,
  },
  loss: {
    editable: false,
    sendable: false,
    revisable: true,
    outcome: true,
    pending: false,
    final: true,
    canSetOutcome: true,
    canCreateBooking: false,
  },
  expired: {
    editable: false,
    sendable: false,
    revisable: true,
    outcome: true,
    pending: false,
    final: true,
    canSetOutcome: true,
    canCreateBooking: false,
  },
}

describe("quoteStatusCapabilities", () => {
  test.each(QUOTE_STATUSES)("matrix for %s", (status) => {
    const caps = quoteStatusCapabilities(status)
    expect(caps.known).toBe(true)
    expect(caps).toMatchObject(EXPECTED[status])
  })

  test("unknown status is not known and allows nothing", () => {
    expect(quoteStatusCapabilities("booking_confirmed")).toEqual({
      known: false,
      editable: false,
      sendable: false,
      revisable: false,
      outcome: false,
      pending: false,
      final: false,
      canSetOutcome: false,
      canCreateBooking: false,
      label: null,
      tone: null,
    })
  })

  test("isQuoteStatus narrows known values only", () => {
    expect(isQuoteStatus("draft")).toBe(true)
    expect(isQuoteStatus("ready_to_send")).toBe(true)
    expect(isQuoteStatus("loss")).toBe(true)
    expect(isQuoteStatus("lost")).toBe(false)
    expect(isQuoteStatus("nope")).toBe(false)
  })

  test("formatQuoteStatusLabel matches product copy", () => {
    expect(formatQuoteStatusLabel("needs_attention")).toBe("Needs attention")
    expect(formatQuoteStatusLabel("ready_to_send")).toBe("Ready to send")
    expect(formatQuoteStatusLabel("loss")).toBe("Loss")
  })
})
