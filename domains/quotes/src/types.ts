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

/** Stored on lanes/legs — aligned with Starboard qv2 service_type values. */
export const SERVICE_TYPES = [
  "fcl",
  "lcl",
  "air",
  "ftl",
  "ltl",
  "origin_cartage",
  "destination_cartage",
  "origin_drayage",
  "destination_drayage",
  "cartage",
  "rail",
  "other",
] as const

export type ServiceType = (typeof SERVICE_TYPES)[number]

/** Point-to-point trucking modes (door → door, no ports). */
export const P2P_SERVICE_TYPES = ["ftl", "ltl"] as const

export type P2pServiceType = (typeof P2P_SERVICE_TYPES)[number]

export function isP2pServiceType(
  value: string | null | undefined
): value is P2pServiceType {
  return value === "ftl" || value === "ltl"
}

/** Quotes list / filter dropdown — labels match product UI. */
export const QUOTE_LIST_MODES = [
  { value: "fcl", label: "FCL" },
  { value: "lcl", label: "LCL" },
  { value: "air", label: "Air" },
  { value: "ltl", label: "LTL" },
  { value: "ftl", label: "FTL" },
  { value: "origin_cartage", label: "Cartage (Origin)" },
  { value: "destination_cartage", label: "Cartage (Dest)" },
  { value: "origin_drayage", label: "Drayage (Origin)" },
  { value: "destination_drayage", label: "Drayage (Dest)" },
] as const

export type QuoteListMode = (typeof QUOTE_LIST_MODES)[number]["value"]

/** Main freight modes shown on the lane mode selector (Starboard QGS). */
export const LANE_MODE_OPTIONS = [
  { value: "fcl", label: "FCL" },
  { value: "lcl", label: "LCL" },
  { value: "air", label: "Air" },
  { value: "ltl", label: "LTL" },
  { value: "ftl", label: "FTL" },
] as const satisfies ReadonlyArray<{ value: QuoteListMode; label: string }>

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

export const CHARGE_LINE_KINDS = [
  "freight",
  "surcharge",
  "accessorial",
  "fee",
  "tax",
  "other",
] as const

export type ChargeLineKind = (typeof CHARGE_LINE_KINDS)[number]

export const CALC_METHODS = ["flat", "per_unit", "percent"] as const

export type CalcMethod = (typeof CALC_METHODS)[number]

export type MoneyAmount = {
  currency: string
  buy: number
  sell: number
}

export type ChargeLineInput = {
  currency: string
  buyAmount: number | null
  sellAmount: number | null
  quantity: number | null
  calcMethod: string
  includedInTotal: boolean
}

export type QuoteTotals = {
  buy: number
  sell: number
  margin: number
  marginPct: number | null
}
