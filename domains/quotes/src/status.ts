import {
  EDITABLE_QUOTE_STATUSES,
  FINAL_QUOTE_STATUSES,
  OUTCOME_QUOTE_STATUSES,
  PENDING_QUOTE_STATUSES,
  QUOTE_STATUS_LABELS,
  QUOTE_STATUS_TONES,
  QUOTE_STATUSES,
  REVISABLE_QUOTE_STATUSES,
  SENDABLE_QUOTE_STATUSES,
  type QuoteStatus,
  type QuoteStatusTone,
} from "./types"

const SET_OUTCOME_STATUSES: readonly QuoteStatus[] = [
  "sent",
  "won",
  "loss",
  "expired",
]

const BOOKING_STATUSES: readonly QuoteStatus[] = ["sent", "won"]

function includesStatus(list: readonly QuoteStatus[], status: string): boolean {
  return (list as readonly string[]).includes(status)
}

export type QuoteStatusCapabilities = {
  /** Status is a known QuoteStatus value. */
  known: boolean
  editable: boolean
  sendable: boolean
  revisable: boolean
  /** Status is an outcome terminal (won/loss/expired). */
  outcome: boolean
  pending: boolean
  final: boolean
  canSetOutcome: boolean
  canCreateBooking: boolean
  label: string | null
  tone: QuoteStatusTone | null
}

/** Single source of truth for what a quote status allows. */
export function quoteStatusCapabilities(
  status: string
): QuoteStatusCapabilities {
  const known = includesStatus(QUOTE_STATUSES, status)
  const typed = known ? (status as QuoteStatus) : null
  return {
    known,
    editable: includesStatus(EDITABLE_QUOTE_STATUSES, status),
    sendable: includesStatus(SENDABLE_QUOTE_STATUSES, status),
    revisable: includesStatus(REVISABLE_QUOTE_STATUSES, status),
    outcome: includesStatus(OUTCOME_QUOTE_STATUSES, status),
    pending: includesStatus(PENDING_QUOTE_STATUSES, status),
    final: includesStatus(FINAL_QUOTE_STATUSES, status),
    canSetOutcome: includesStatus(SET_OUTCOME_STATUSES, status),
    canCreateBooking: includesStatus(BOOKING_STATUSES, status),
    label: typed ? QUOTE_STATUS_LABELS[typed] : null,
    tone: typed ? QUOTE_STATUS_TONES[typed] : null,
  }
}

export function isQuoteStatus(value: string): value is QuoteStatus {
  return quoteStatusCapabilities(value).known
}

export function formatQuoteStatusLabel(status: string): string {
  return quoteStatusCapabilities(status).label ?? status
}
