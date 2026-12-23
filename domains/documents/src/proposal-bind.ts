import {
  convertToBase,
  roundMoney,
  type FxRateTable,
} from "@workspace/fx/convert"

type ChargeLike = {
  name?: unknown
  kind?: unknown
  currency?: unknown
  sellAmount?: unknown
  isBaseFreight?: unknown
  includedInTotal?: unknown
}

type CargoLike = {
  cargoType?: unknown
  containerType?: unknown
  pieces?: unknown
  notes?: unknown
}

type LegLike = {
  originName?: unknown
  originCode?: unknown
  destinationName?: unknown
  destinationCode?: unknown
  carrierNameSnapshot?: unknown
  transitDaysMin?: unknown
  transitDaysMax?: unknown
  inScope?: unknown
  isRateAlternative?: unknown
  fcl?: { containerType?: unknown; containerQty?: unknown } | null
  details?: { containerType?: unknown; containerQty?: unknown } | null
  chargeLines?: ChargeLike[]
}

export type ProposalBindSource = {
  quote: {
    quoteNumber?: string | null
    shortId?: string | null
    displayCurrency?: string | null
    incoterm?: string | null
    commodity?: string | null
    validTo?: string | Date | null
    createdAt?: string | Date | null
    updatedAt?: string | Date | null
    customerNameSnapshot?: string | null
    customerEmailSnapshot?: string | null
    totalSellAmount?: string | number | null
    fxRates?: FxRateTable | null
  }
  lanes: Array<{
    primaryServiceType?: string | null
    originName?: string | null
    originCode?: string | null
    originCountry?: string | null
    destinationName?: string | null
    destinationCode?: string | null
    destinationCountry?: string | null
    cargos?: CargoLike[]
    legs?: LegLike[]
  }>
  chargeLines?: ChargeLike[]
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
]

function text(value: unknown): string {
  if (typeof value === "string") return value.trim()
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value)
  }
  return ""
}

function amountNumber(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0
  if (typeof value !== "string" || !value.trim()) return 0
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

export function formatProposalMoney(value: unknown, currency: string): string {
  const amount = amountNumber(value)
  return `${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`
}

function formatLongDate(value: string | Date | null | undefined): string {
  if (!value) return ""
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`
}

function formatExpiry(value: string | Date | null | undefined): string {
  if (!value) return "-"
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return "-"
  return `${date.getUTCMonth() + 1}/${date.getUTCDate()}/${date.getUTCFullYear()}`
}

function locodeOf(name: unknown, code: unknown): string {
  const locode = text(code).toUpperCase()
  if (locode) return locode
  const place = text(name).toUpperCase()
  return /^[A-Z]{2}[A-Z0-9]{3}$/.test(place) ? place : ""
}

function serviceLabel(value: unknown): string {
  const raw = text(value).toLowerCase().replace(/[_-]+/g, " ")
  if (!raw) return ""
  if (raw === "fcl" || raw === "ocean fcl") return "Ocean FCL"
  if (raw === "lcl" || raw === "ocean lcl") return "Ocean LCL"
  if (raw === "air") return "Air"
  return raw.replace(/\b\w/g, (char) => char.toUpperCase())
}

function placeLabel(name: unknown, code: unknown): string {
  const place = text(name)
  const locode = locodeOf(name, code)
  if (place && locode && place.toUpperCase() !== locode) {
    return `${place} (${locode})`
  }
  return place || locode
}

function countryLabel(country: unknown, code: unknown): string {
  const raw = text(country) || text(code).slice(0, 2)
  if (!raw) return ""
  if (raw.length === 2) {
    try {
      return (
        new Intl.DisplayNames(["en"], { type: "region" }).of(
          raw.toUpperCase()
        ) ?? raw.toUpperCase()
      )
    } catch {
      return raw.toUpperCase()
    }
  }
  return raw
}

function included(lines: ChargeLike[] | undefined): ChargeLike[] {
  return (lines ?? []).filter((line) => line.includedInTotal !== false)
}

function isFreight(line: ChargeLike): boolean {
  return (
    Boolean(line.isBaseFreight) || text(line.kind).toLowerCase() === "freight"
  )
}

function pricedLegs(legs: LegLike[] | undefined): LegLike[] {
  const list = legs ?? []
  const selected = list.filter(
    (leg) => leg.inScope !== false && !leg.isRateAlternative
  )
  if (selected.length > 0) return selected
  const withCharges = list.filter((leg) => (leg.chargeLines ?? []).length > 0)
  return withCharges.length > 0 ? withCharges : list
}

function containerOf(leg: LegLike): string {
  return text(leg.fcl?.containerType) || text(leg.details?.containerType)
}

export function proposalEquipmentRows(
  source: ProposalBindSource
): Array<Record<string, unknown>> {
  const totals = new Map<string, number>()
  for (const lane of source.lanes) {
    for (const cargo of lane.cargos ?? []) {
      const type = text(cargo.containerType) || text(cargo.cargoType)
      if (!type) continue
      totals.set(type, (totals.get(type) ?? 0) + (Number(cargo.pieces) || 1))
    }
    for (const leg of pricedLegs(lane.legs)) {
      const type = containerOf(leg)
      if (!type || totals.has(type)) continue
      totals.set(
        type,
        Number(leg.fcl?.containerQty ?? leg.details?.containerQty) || 1
      )
    }
  }
  return [...totals.entries()].map(([containerType, quantity]) => ({
    containerType,
    quantity,
    details: { containerType, quantity },
  }))
}

/**
 * A line's sell amount in the quote's currency. Without a rate it stays in its
 * own currency, so it is never printed as if it were the quote's.
 */
function quotedSell(
  line: ChargeLike,
  currency: string,
  fx: FxRateTable | null | undefined
) {
  const from = text(line.currency).toUpperCase() || currency
  const amount = amountNumber(line.sellAmount)
  if (from === currency) return { amount, currency, converted: true }
  if (fx?.base !== currency || !fx.rates[from]) {
    return { amount, currency: from, converted: false }
  }
  return {
    amount: roundMoney(convertToBase(amount, from, fx), currency),
    currency,
    converted: true,
  }
}

export function proposalPriceRows(
  source: ProposalBindSource
): Array<Record<string, unknown>> {
  const currency = text(source.quote.displayCurrency) || "USD"
  const expiry = formatExpiry(source.quote.validTo)
  const rows: Array<Record<string, unknown>> = []

  for (const lane of source.lanes) {
    const legs = pricedLegs(lane.legs)
    const groups =
      legs.length > 0
        ? legs.map((leg) => ({
            leg,
            charges: included(
              (leg.chargeLines ?? []).length > 0
                ? leg.chargeLines
                : source.chargeLines
            ),
          }))
        : [{ leg: undefined, charges: included(source.chargeLines) }]

    for (const group of groups) {
      if (group.charges.length === 0) continue
      const freight = group.charges.find(isFreight) ?? group.charges[0]!
      const extras = group.charges.filter((line) => line !== freight)
      const container = group.leg ? containerOf(group.leg) : ""
      const carrier = text(group.leg?.carrierNameSnapshot)
      const origin = placeLabel(
        group.leg?.originName ?? lane.originName,
        group.leg?.originCode ?? lane.originCode
      )
      const destination = placeLabel(
        group.leg?.destinationName ?? lane.destinationName,
        group.leg?.destinationCode ?? lane.destinationCode
      )
      const route = `${origin || "-"} → ${destination || "-"}`
      const min = Number(group.leg?.transitDaysMin)
      const max = Number(group.leg?.transitDaysMax)
      const transit =
        min && max && min !== max
          ? `${min}–${max} days`
          : min || max
            ? `${min || max} days`
            : "-"
      const sell = (line: ChargeLike) =>
        quotedSell(line, currency, source.quote.fxRates)
      const money = (line: ChargeLike) => {
        const quoted = sell(line)
        return formatProposalMoney(quoted.amount, quoted.currency)
      }
      const complete = group.charges.every((line) => sell(line).converted)
      const subtotal = group.charges.reduce(
        (sum, line) => sum + sell(line).amount,
        0
      )
      rows.push({
        title: [route, [container, carrier].filter(Boolean).join(" ")]
          .filter(Boolean)
          .join(" - "),
        freightName: text(freight.name) || "Ocean Freight",
        freightAmount: money(freight),
        carrier: carrier || "-",
        transit,
        route,
        expiry,
        extras: extras
          .map((line) => `${text(line.name) || "Charge"}\n${money(line)}`)
          .join("\n\n"),
        extraNames: extras
          .map((line) => text(line.name) || "Charge")
          .join("\n"),
        extraAmounts: extras.map(money).join("\n"),
        subtotalLabel: container ? `Subtotal (${container})` : "Subtotal",
        subtotal: complete ? formatProposalMoney(subtotal, currency) : "-",
        subtotalAmount: subtotal,
      })
    }
  }

  const quoteExtras = included(source.chargeLines)
  const legsHaveCharges = source.lanes.some((lane) =>
    (lane.legs ?? []).some((leg) => (leg.chargeLines ?? []).length > 0)
  )
  if (legsHaveCharges && quoteExtras.length > 0 && rows.length > 0) {
    const last = rows[rows.length - 1]!
    const extraNames = [
      text(last.extraNames),
      ...quoteExtras.map((line) => text(line.name) || "Charge"),
    ]
      .filter(Boolean)
      .join("\n")
    const extras = quoteExtras.map((line) =>
      quotedSell(line, currency, source.quote.fxRates)
    )
    const extraAmounts = [
      text(last.extraAmounts),
      ...extras.map((line) => formatProposalMoney(line.amount, line.currency)),
    ]
      .filter(Boolean)
      .join("\n")
    const subtotal =
      amountNumber(last.subtotalAmount) +
      extras.reduce((sum, line) => sum + line.amount, 0)
    last.extraNames = extraNames
    last.extraAmounts = extraAmounts
    last.subtotalAmount = subtotal
    if (last.subtotal !== "-" && extras.every((line) => line.converted)) {
      last.subtotal = formatProposalMoney(subtotal, currency)
    } else {
      last.subtotal = "-"
    }
  }
  return rows
}

export function proposalBindFields(
  source: ProposalBindSource
): Record<string, unknown> {
  const lane = source.lanes[0]
  const currency = text(source.quote.displayCurrency) || "USD"
  const prices = proposalPriceRows(source)
  const cardTotal = prices.reduce(
    (sum, row) => sum + amountNumber(row.subtotalAmount),
    0
  )
  const quoteTotal = amountNumber(source.quote.totalSellAmount)
  const description =
    source.lanes
      .flatMap((item) => item.cargos ?? [])
      .map((cargo) => text(cargo.notes))
      .find(Boolean) ?? ""
  const originCode = locodeOf(lane?.originName, lane?.originCode)
  const destinationCode = locodeOf(lane?.destinationName, lane?.destinationCode)
  return {
    proposalNumber:
      text(source.quote.shortId) || text(source.quote.quoteNumber),
    dateSubmitted: formatLongDate(
      source.quote.createdAt ?? source.quote.updatedAt
    ),
    validUntilDisplay: formatLongDate(source.quote.validTo),
    routeBanner: lane
      ? `${originCode || text(lane.originName) || "-"} → ${destinationCode || text(lane.destinationName) || "-"}`
      : "",
    serviceLabel: serviceLabel(lane?.primaryServiceType),
    originCountry: countryLabel(lane?.originCountry, originCode),
    destinationCountry: countryLabel(lane?.destinationCountry, destinationCode),
    description,
    paymentTerms: "",
    insurance: "Not Specified",
    grandTotalDisplay: formatProposalMoney(quoteTotal || cardTotal, currency),
  }
}
