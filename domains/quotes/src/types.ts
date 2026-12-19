export const QUOTE_STATUSES = [
  "needs_attention",
  "draft",
  "sourcing",
  "ready_to_send",
  "sent",
  "won",
  "loss",
  "expired",
] as const

export type QuoteStatus = (typeof QUOTE_STATUSES)[number]

export const PENDING_QUOTE_STATUSES: readonly QuoteStatus[] = [
  "needs_attention",
  "draft",
  "sourcing",
  "ready_to_send",
  "sent",
]

export const FINAL_QUOTE_STATUSES: readonly QuoteStatus[] = [
  "won",
  "loss",
  "expired",
]

/** Product UI labels — match Starboard quotes status rail. */
export const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  needs_attention: "Needs attention",
  draft: "Draft",
  sourcing: "Sourcing",
  ready_to_send: "Ready to send",
  sent: "Sent",
  won: "Won",
  loss: "Loss",
  expired: "Expired",
}

export type QuoteStatusTone =
  | "attention"
  | "neutral"
  | "active"
  | "success"
  | "danger"
  | "muted"

export const QUOTE_STATUS_TONES: Record<QuoteStatus, QuoteStatusTone> = {
  needs_attention: "attention",
  draft: "neutral",
  sourcing: "active",
  ready_to_send: "active",
  sent: "active",
  won: "success",
  loss: "danger",
  expired: "muted",
}

export const EDITABLE_QUOTE_STATUSES: readonly QuoteStatus[] = [
  "needs_attention",
  "draft",
  "sourcing",
  "ready_to_send",
]

export const SENDABLE_QUOTE_STATUSES: readonly QuoteStatus[] = [
  "draft",
  "ready_to_send",
]

/** Sent (or later) quotes that can be cloned into a new draft revision. */
export const REVISABLE_QUOTE_STATUSES: readonly QuoteStatus[] = [
  "sent",
  "won",
  "loss",
  "expired",
]

export const QUOTE_EVENT_TYPES = [
  "created",
  "saved",
  "sent",
  "revised",
  "outcome",
  "pricing_applied",
  "booking_requested",
  "restored",
  "checkpoint",
] as const

export type QuoteEventType = (typeof QUOTE_EVENT_TYPES)[number]

export const QUOTE_EVENT_TYPE_LABELS: Record<QuoteEventType, string> = {
  created: "Created",
  saved: "Saved",
  sent: "Sent",
  revised: "Revised",
  outcome: "Outcome",
  pricing_applied: "Pricing applied",
  booking_requested: "Booking requested",
  restored: "Restored",
  checkpoint: "Checkpoint",
}

/** Humanized label for a quote event type; falls back for unknown values. */
export function formatQuoteEventType(type: string): string {
  if ((QUOTE_EVENT_TYPES as readonly string[]).includes(type)) {
    return QUOTE_EVENT_TYPE_LABELS[type as QuoteEventType]
  }
  return type
    .split(/[_-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ")
}

export const BOOKING_CHANNELS = [
  "manual",
  "carrier_api",
  "marketplace",
] as const

export type BookingChannel = (typeof BOOKING_CHANNELS)[number]

export const OUTCOME_QUOTE_STATUSES: readonly QuoteStatus[] = [
  "won",
  "loss",
  "expired",
]

/** CRM company roles used on quote customer filters / snapshots. */
export const COMPANY_TYPES = [
  { value: "customer", label: "Customer" },
  { value: "vendor", label: "Vendor" },
  { value: "agent", label: "Agent" },
  { value: "carrier", label: "Carrier" },
  { value: "dest_agent", label: "Dest Agent" },
  { value: "origin_agent", label: "Origin Agent" },
] as const

export type CompanyType = (typeof COMPANY_TYPES)[number]["value"]

/** Pull the `value` field off a non-empty option list for `z.enum`. */
export function optionValues<
  const T extends readonly [{ value: string }, ...{ value: string }[]],
>(options: T): [T[number]["value"], ...T[number]["value"][]] {
  const [first, ...rest] = options
  return [first.value, ...rest.map((item) => item.value)]
}

export type MoneyAmount = {
  currency: string
  buy: number
  sell: number
}

/** Already-rated line amounts. Packs decide quantity and calc method before totaling. */
export type ChargeLineInput = {
  buyAmount: number | null
  sellAmount: number | null
  includedInTotal: boolean
}

export type QuoteTotals = {
  buy: number
  sell: number
  margin: number
  marginPct: number | null
}
