import { DEFAULT_PROPOSAL_TERMS } from "./proposal-terms"
import type { LetterheadFields, TemplateDocument } from "./types"

export type ProposalLetterhead = LetterheadFields

export type ProposalCharge = {
  name: string
  kind?: string | null
  currency?: string | null
  sellAmount?: string | number | null
  isBaseFreight?: boolean | null
  includedInTotal?: boolean | null
}

export type ProposalCargo = {
  cargoType?: string | null
  containerType?: string | null
  pieces?: number | null
  notes?: string | null
}

export type ProposalLeg = {
  originName?: string | null
  originCode?: string | null
  destinationName?: string | null
  destinationCode?: string | null
  carrierNameSnapshot?: string | null
  transitDaysMin?: number | null
  transitDaysMax?: number | null
  inScope?: boolean | null
  isRateAlternative?: boolean | null
  fcl?: {
    containerType?: string | null
    containerQty?: number | null
  } | null
  chargeLines?: ProposalCharge[]
}

export type ProposalLane = {
  primaryServiceType?: string | null
  originName?: string | null
  originCode?: string | null
  originCountry?: string | null
  destinationName?: string | null
  destinationCode?: string | null
  destinationCountry?: string | null
  cargos?: ProposalCargo[]
  legs?: ProposalLeg[]
}

export type ProposalQuoteSource = {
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
  }
  lanes: ProposalLane[]
  chargeLines?: ProposalCharge[]
}

export type ProposalPriceLine = {
  name: string
  amount: string
}

export type ProposalPriceCard = {
  title: string
  freightName: string
  freightAmount: string
  carrier: string
  transit: string
  route: string
  expiry: string
  extras: ProposalPriceLine[]
  subtotalLabel: string
  subtotal: string
}

export type ProposalModel = {
  quoteNumber: string
  preparedFor: string
  dateSubmitted: string
  validUntil: string
  contactEmail: string
  routeBanner: string
  mode: string
  freightTerm: string
  serviceType: string
  commodity: string
  description: string
  equipment: Array<{ type: string; quantity: string }>
  originCountry: string
  destinationCountry: string
  paymentTerms: string
  insurance: string
  cards: ProposalPriceCard[]
  grandTotal: string
  terms: string[]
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
  return typeof value === "string" ? value.trim() : ""
}

function dash(value: unknown): string {
  const next = text(value)
  return next || "-"
}

function asDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

function formatLongDate(value: string | Date | null | undefined): string {
  const date = asDate(value)
  if (!date) return "-"
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`
}

function formatExpiry(value: string | Date | null | undefined): string {
  const date = asDate(value)
  if (!date) return "-"
  return `${date.getUTCMonth() + 1}/${date.getUTCDate()}/${date.getUTCFullYear()}`
}

function amountNumber(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0
  if (typeof value !== "string" || !value.trim()) return 0
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : 0
}

function formatMoney(
  value: string | number | null | undefined,
  currency: string
): string {
  const amount = amountNumber(value)
  return `${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} ${currency}`
}

function countryLabel(
  country: string | null | undefined,
  code: string | null | undefined
): string {
  const raw = text(country) || text(code).slice(0, 2)
  if (!raw) return "-"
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

function locodeOf(
  name: string | null | undefined,
  code: string | null | undefined
): string {
  const locode = text(code).toUpperCase()
  if (locode) return locode
  const place = text(name).toUpperCase()
  return /^[A-Z]{2}[A-Z0-9]{3}$/.test(place) ? place : ""
}

function serviceLabel(value: string | null | undefined): string {
  const raw = text(value).toLowerCase().replace(/[_-]+/g, " ")
  if (!raw) return "-"
  if (raw === "fcl" || raw === "ocean fcl") return "Ocean FCL"
  if (raw === "lcl" || raw === "ocean lcl") return "Ocean LCL"
  if (raw === "air") return "Air"
  return raw
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .replace(/\bFcl\b/g, "FCL")
    .replace(/\bLcl\b/g, "LCL")
}

function placeLabel(
  name: string | null | undefined,
  code: string | null | undefined
) {
  const place = text(name)
  const locode = locodeOf(name, code)
  if (place && locode && place.toUpperCase() !== locode) {
    return `${place} (${locode})`
  }
  return place || locode || "-"
}

function routeLabel(lane: ProposalLane, leg?: ProposalLeg): string {
  const origin = placeLabel(
    leg?.originName ?? lane.originName,
    leg?.originCode ?? lane.originCode
  )
  const destination = placeLabel(
    leg?.destinationName ?? lane.destinationName,
    leg?.destinationCode ?? lane.destinationCode
  )
  return `${origin} → ${destination}`
}

function transitLabel(leg: ProposalLeg | undefined): string {
  const min = leg?.transitDaysMin
  const max = leg?.transitDaysMax
  if (min && max && min !== max) return `${min}–${max} days`
  const days = min ?? max
  return days ? `${days} days` : "-"
}

function includedCharges(
  lines: ProposalCharge[] | undefined
): ProposalCharge[] {
  return (lines ?? []).filter((line) => line.includedInTotal !== false)
}

function isFreight(line: ProposalCharge): boolean {
  return (
    Boolean(line.isBaseFreight) || text(line.kind).toLowerCase() === "freight"
  )
}

function pricedLegs(lane: ProposalLane): ProposalLeg[] {
  const legs = lane.legs ?? []
  const selected = legs.filter(
    (leg) => leg.inScope !== false && !leg.isRateAlternative
  )
  if (selected.length > 0) return selected
  const withCharges = legs.filter((leg) => (leg.chargeLines ?? []).length > 0)
  return withCharges.length > 0 ? withCharges : legs
}

function equipmentRows(
  lanes: ProposalLane[]
): Array<{ type: string; quantity: string }> {
  const totals = new Map<string, number>()
  for (const lane of lanes) {
    for (const cargo of lane.cargos ?? []) {
      const type = text(cargo.containerType) || text(cargo.cargoType)
      if (!type) continue
      totals.set(type, (totals.get(type) ?? 0) + (cargo.pieces ?? 1))
    }
    for (const leg of pricedLegs(lane)) {
      const type = text(leg.fcl?.containerType)
      if (!type || totals.has(type)) continue
      totals.set(type, leg.fcl?.containerQty ?? 1)
    }
  }
  if (totals.size === 0) return [{ type: "-", quantity: "-" }]
  return [...totals.entries()].map(([type, quantity]) => ({
    type,
    quantity: String(quantity),
  }))
}

function cardFromCharges(
  lane: ProposalLane,
  leg: ProposalLeg | undefined,
  charges: ProposalCharge[],
  currency: string,
  expiry: string
): ProposalPriceCard {
  const freight = charges.find(isFreight) ?? charges[0]
  const extras = charges.filter((line) => line !== freight)
  const container = text(leg?.fcl?.containerType)
  const carrier = text(leg?.carrierNameSnapshot)
  const route = routeLabel(lane, leg)
  const title = [route, [container, carrier].filter(Boolean).join(" ")]
    .filter(Boolean)
    .join(" - ")
  const subtotal = charges.reduce(
    (sum, line) => sum + amountNumber(line.sellAmount),
    0
  )
  return {
    title: title || route,
    freightName: text(freight?.name) || "Ocean Freight",
    freightAmount: formatMoney(freight?.sellAmount ?? 0, currency),
    carrier: carrier || "-",
    transit: transitLabel(leg),
    route,
    expiry,
    extras: extras.map((line) => ({
      name: text(line.name) || "Charge",
      amount: formatMoney(line.sellAmount, currency),
    })),
    subtotalLabel: container ? `Subtotal (${container})` : "Subtotal",
    subtotal: formatMoney(subtotal, currency),
  }
}

export function isProposalDocument(document: TemplateDocument): boolean {
  return document.layout === "proposal"
}

export { seedProposalDocument } from "./proposal-blocks"

export function proposalSourceFromDetail(detail: {
  quote: ProposalQuoteSource["quote"]
  lanes: Array<
    Omit<ProposalLane, "cargos" | "legs"> & {
      cargos?: Array<ProposalCargo | Record<string, unknown>>
      legs?: Array<ProposalLeg | Record<string, unknown>>
    }
  >
  chargeLines?: Array<ProposalCharge | Record<string, unknown>>
}): ProposalQuoteSource {
  return {
    quote: detail.quote,
    lanes: detail.lanes as ProposalLane[],
    chargeLines: detail.chargeLines as ProposalCharge[] | undefined,
  }
}

export function sampleProposalQuote(): ProposalQuoteSource {
  const expiry = "2045-07-31"
  const route = {
    originName: "Shanghai",
    originCode: "CNSHA",
    originCountry: "CN",
    destinationName: "Los Angeles",
    destinationCode: "USLAX",
    destinationCountry: "US",
  }
  const containers = [
    { type: "20GP", freight: "5115.00" },
    { type: "40GP", freight: "6315.00" },
    { type: "40HC", freight: "6315.00" },
  ]
  return {
    quote: {
      quoteNumber: "Q-2026-8J885U",
      shortId: "8J885U",
      displayCurrency: "USD",
      incoterm: null,
      commodity: null,
      validTo: "2026-12-31",
      createdAt: "2026-12-18",
      customerNameSnapshot: null,
      customerEmailSnapshot: null,
      totalSellAmount: "18075.00",
    },
    lanes: [
      {
        primaryServiceType: "ocean_fcl",
        ...route,
        cargos: containers.map((item) => ({
          cargoType: "General",
          containerType: item.type,
          pieces: 1,
        })),
        legs: containers.map((item) => ({
          ...route,
          carrierNameSnapshot: "ZIM",
          transitDaysMin: 14,
          transitDaysMax: 14,
          inScope: true,
          isRateAlternative: false,
          fcl: { containerType: item.type, containerQty: 1 },
          chargeLines: [
            {
              name: "Ocean Freight",
              kind: "freight",
              currency: "USD",
              sellAmount: item.freight,
              isBaseFreight: true,
              includedInTotal: true,
            },
            {
              name: "File Charges",
              kind: "surcharge",
              currency: "USD",
              sellAmount: "110.00",
              isBaseFreight: false,
              includedInTotal: true,
            },
          ],
        })),
      },
    ],
    chargeLines: [],
  }
}

export function buildProposalModel(
  source: ProposalQuoteSource,
  terms = DEFAULT_PROPOSAL_TERMS
): ProposalModel {
  const quote = source.quote
  const currency = text(quote.displayCurrency) || "USD"
  const lane = source.lanes[0]
  const expiry = formatExpiry(quote.validTo)
  const cards: ProposalPriceCard[] = []

  for (const item of source.lanes) {
    const legs = pricedLegs(item)
    if (legs.length === 0) {
      const charges = includedCharges(source.chargeLines)
      if (charges.length > 0) {
        cards.push(cardFromCharges(item, undefined, charges, currency, expiry))
      }
      continue
    }
    for (const leg of legs) {
      const charges = includedCharges(
        (leg.chargeLines ?? []).length > 0
          ? leg.chargeLines
          : source.chargeLines
      )
      if (charges.length === 0) continue
      cards.push(cardFromCharges(item, leg, charges, currency, expiry))
    }
  }

  if (
    cards.length === 0 &&
    includedCharges(source.chargeLines).length > 0 &&
    lane
  ) {
    cards.push(
      cardFromCharges(
        lane,
        pricedLegs(lane)[0],
        includedCharges(source.chargeLines),
        currency,
        expiry
      )
    )
  }

  const cardTotal = cards.reduce((sum, card) => {
    return sum + amountNumber(card.subtotal.replace(/[^\d.-]/g, ""))
  }, 0)
  const quoteTotal = amountNumber(quote.totalSellAmount)
  const description =
    source.lanes
      .flatMap((item) => item.cargos ?? [])
      .map((cargo) => text(cargo.notes))
      .find(Boolean) ?? ""

  return {
    quoteNumber: dash(quote.shortId || quote.quoteNumber),
    preparedFor: dash(quote.customerNameSnapshot),
    dateSubmitted: formatLongDate(quote.createdAt ?? quote.updatedAt),
    validUntil: formatLongDate(quote.validTo),
    contactEmail: dash(quote.customerEmailSnapshot),
    routeBanner: lane
      ? `${dash(locodeOf(lane.originName, lane.originCode) || lane.originName)} → ${dash(locodeOf(lane.destinationName, lane.destinationCode) || lane.destinationName)}`
      : "-",
    mode: serviceLabel(lane?.primaryServiceType),
    freightTerm: dash(quote.incoterm),
    serviceType: serviceLabel(lane?.primaryServiceType),
    commodity: dash(quote.commodity),
    description: dash(description),
    equipment: equipmentRows(source.lanes),
    originCountry: countryLabel(
      lane?.originCountry,
      locodeOf(lane?.originName, lane?.originCode)
    ),
    destinationCountry: countryLabel(
      lane?.destinationCountry,
      locodeOf(lane?.destinationName, lane?.destinationCode)
    ),
    paymentTerms: "",
    insurance: "Not Specified",
    cards,
    grandTotal: formatMoney(quoteTotal || cardTotal, currency),
    terms: terms
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
  }
}
