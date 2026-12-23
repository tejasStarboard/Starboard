import type { FxRateTable } from "@workspace/fx"
import {
  foreignCurrencies,
  formatQuantity,
  parseNumeric,
  sumChargeLines,
} from "@workspace/quotes"

import type {
  ChargeLineDraft,
  RateOption,
} from "@/components/rates/rate-option-model"
import { orderedRateLegs, primaryLeg } from "@/lib/quote-legs"
import { chargeInputs } from "@/lib/quote-charge-inputs"
import type { ChargeLine, Lane, QuoteDetail } from "@/lib/quotes-api.types"
import type { LaneDraftValues } from "@/lib/quote-form-schema"

export type RateDraftSnapshot = {
  options: RateOption[]
  activeId: string
  markupMode: "amount" | "percent"
  markupInput: string
  markupManual: boolean
}

export type RateChargeLineSave = {
  sortOrder: number
  name: string
  kind: string
  currency: string
  buyAmount: string
  sellAmount: string
  quantity: string
  unit: string | null
  calcMethod: string
  isBaseFreight: boolean
  includedInTotal: boolean
  containerType: string | null
  fromRate: boolean
}

export type RateLegSave = {
  rateOptionLabel: string
  rateOptionKind: string
  isRateAlternative: boolean
  carrierNameSnapshot: string | null
  vendorNameSnapshot: string | null
  vendorCompanyId: string | null
  transitDaysMin: number | null
  transitDaysMax: number | null
  sourceRateId: string | null
  chargeLines: RateChargeLineSave[]
}

export type RateLaneSave = {
  legs: RateLegSave[]
}

export function parseTransitDays(value: string): number | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const parsed = Number(trimmed)
  if (!Number.isFinite(parsed)) return null
  return Math.max(0, Math.round(parsed))
}

export function serializeRateDraft(snapshot: RateDraftSnapshot): string {
  return JSON.stringify({
    options: snapshot.options.map((option) => ({
      label: option.label,
      kind: option.kind,
      carrierName: option.carrierName,
      vendorName: option.vendorName,
      vendorCompanyId: option.vendorCompanyId,
      origin: option.origin,
      destination: option.destination,
      transitDaysMin: option.transitDaysMin,
      transitDaysMax: option.transitDaysMax,
      dedupKey: option.dedupKey,
      lines: option.lines.map((line) => ({
        name: line.name,
        kind: line.kind,
        currency: line.currency,
        buyAmount: line.buyAmount,
        sellAmount: line.sellAmount,
        quantity: formatQuantity(line.quantity),
        unit: line.unit,
        calcMethod: line.calcMethod,
        isBaseFreight: line.isBaseFreight,
        includedInTotal: line.includedInTotal,
        containerLabel: line.containerLabel,
        group: line.group,
      })),
    })),
    markupManual: snapshot.markupManual,
    markupMode: snapshot.markupManual ? snapshot.markupMode : "amount",
    markupInput: snapshot.markupManual ? snapshot.markupInput : "",
  })
}

export function applyMarkupToLines(
  lines: ChargeLineDraft[],
  snapshot: RateDraftSnapshot,
  fx: FxRateTable
): ChargeLineDraft[] {
  if (!snapshot.markupManual) return lines
  const included = lines.filter((line) => line.includedInTotal)
  const inputs = chargeInputs(included)
  // Without every rate the totals are unknown, so sell amounts are left alone.
  const unknown = foreignCurrencies(inputs, fx.base).some(
    (code) => !fx.rates[code]
  )
  if (unknown) return lines

  const { buy, sell } = sumChargeLines(inputs, fx)
  const markupValue = parseNumeric(snapshot.markupInput)
  const markupAmount =
    snapshot.markupMode === "percent" ? buy * (markupValue / 100) : markupValue
  const targetSell = buy + markupAmount
  if (included.length === 0 || Math.abs(targetSell - sell) < 0.005) return lines

  if (sell === 0) {
    const first = included[0]
    if (!first) return lines
    const qty = Math.max(parseNumeric(first.quantity), 1)
    // The target is in the quote's currency; the line may not be.
    const code = first.currency.trim().toUpperCase()
    const rate = code === fx.base ? 1 : (fx.rates[code]?.rate ?? 1)
    return lines.map((line) =>
      line.key === first.key
        ? { ...line, sellAmount: ((targetSell * rate) / qty).toFixed(2) }
        : line
    )
  }

  const scale = targetSell / sell
  return lines.map((line) =>
    line.includedInTotal
      ? {
          ...line,
          sellAmount: (parseNumeric(line.sellAmount) * scale).toFixed(2),
        }
      : line
  )
}

function mapDraftLine(line: ChargeLineDraft, sortOrder: number) {
  return {
    sortOrder,
    name: line.name.trim() || "Charge",
    kind: line.kind || "surcharge",
    currency: line.currency,
    buyAmount: line.buyAmount || "0",
    sellAmount: line.sellAmount || "0",
    quantity: formatQuantity(line.quantity),
    unit: line.unit || null,
    calcMethod: line.calcMethod || "flat",
    isBaseFreight: line.isBaseFreight,
    includedInTotal: line.includedInTotal,
    containerType:
      line.containerLabel.trim() && line.containerLabel !== "—"
        ? line.containerLabel
        : null,
    fromRate: line.source === "rate",
  }
}

function rateLegFromOption(
  option: RateOption,
  snapshot: RateDraftSnapshot,
  isAlternative: boolean,
  fx: FxRateTable
): RateLegSave {
  const lines = isAlternative
    ? option.lines
    : applyMarkupToLines(option.lines, snapshot, fx)
  return {
    rateOptionLabel: option.label,
    rateOptionKind: option.kind,
    isRateAlternative: isAlternative,
    carrierNameSnapshot: option.carrierName,
    vendorNameSnapshot: option.vendorName,
    vendorCompanyId: option.vendorCompanyId,
    transitDaysMin: parseTransitDays(option.transitDaysMin),
    transitDaysMax: parseTransitDays(option.transitDaysMax),
    sourceRateId: option.dedupKey,
    chargeLines: lines.map((line, index) => {
      const mapped = mapDraftLine(line, index)
      return isAlternative ? { ...mapped, includedInTotal: false } : mapped
    }),
  }
}

export function rateLaneSaveFromSnapshot(
  snapshot: RateDraftSnapshot,
  fx: FxRateTable
): RateLaneSave {
  const active =
    snapshot.options.find((option) => option.id === snapshot.activeId) ??
    snapshot.options[0]
  if (!active) return { legs: [] }
  const ordered = [
    active,
    ...snapshot.options.filter((option) => option.id !== active.id),
  ]
  return {
    legs: ordered.map((option) =>
      rateLegFromOption(option, snapshot, option.id !== active.id, fx)
    ),
  }
}

function preserveChargeLine(line: ChargeLine, sortOrder: number) {
  return {
    sortOrder,
    name: line.name,
    kind: line.kind,
    currency: line.currency,
    buyAmount: line.buyAmount ?? "0",
    sellAmount: line.sellAmount ?? "0",
    quantity: formatQuantity(line.quantity),
    unit: line.unit,
    calcMethod: line.calcMethod || "flat",
    isBaseFreight: line.isBaseFreight,
    includedInTotal: line.includedInTotal,
    containerType: line.containerType ?? null,
    fromRate: line.fromRate === true,
  }
}

export function chargeLinesForLaneSave(input: {
  detail: QuoteDetail
  lane: LaneDraftValues
  rateSave?: RateLaneSave
}): RateChargeLineSave[] {
  const activeSave = input.rateSave?.legs.find((leg) => !leg.isRateAlternative)
  if (activeSave?.chargeLines.length) return activeSave.chargeLines

  const existing = input.detail.lanes.find((item) => item.id === input.lane.key)
  const existingLines = primaryLeg(existing?.legs)?.chargeLines ?? []
  if (existingLines.length === 0) {
    return []
  }

  return existingLines.map((line, index) => {
    const preserved = preserveChargeLine(line, index)
    if (!line.isBaseFreight && index !== 0) return preserved
    if (!line.isBaseFreight) return preserved
    return {
      ...preserved,
      buyAmount: input.lane.freightBuy,
      sellAmount: input.lane.freightSell,
      includedInTotal: input.lane.inScope,
    }
  })
}

export function transitForLaneSave(input: {
  existing?: Lane
  rateSave?: RateLaneSave
}): { transitDaysMin: number | null; transitDaysMax: number | null } {
  const activeSave = input.rateSave?.legs.find((leg) => !leg.isRateAlternative)
  if (activeSave) {
    return {
      transitDaysMin: activeSave.transitDaysMin,
      transitDaysMax: activeSave.transitDaysMax,
    }
  }
  const existingLeg = primaryLeg(input.existing?.legs)
  return {
    transitDaysMin: existingLeg?.transitDaysMin ?? null,
    transitDaysMax: existingLeg?.transitDaysMax ?? null,
  }
}

type LaneModeFields = {
  serviceType: string
  originName: string | null
  destinationName: string | null
  inScope: boolean
  fcl: {
    containerType: string | null
    containerQty: number
    freeDays: null
    demurrageNotes: null
  } | null
  air: {
    airlineCode: null
    flightNumber: null
    chargeableWeightKg: null
    volumeWeightKg: null
    uldType: null
  } | null
  cartage: {
    vehicleType: null
    waitingHours: null
    distanceKm: null
    pickupWindow: null
  } | null
}

function preserveExistingChargeLines(
  lines: ChargeLine[],
  includedInTotal: boolean | null
) {
  return lines.map((line, index) => {
    const preserved = preserveChargeLine(line, index)
    return includedInTotal == null
      ? preserved
      : { ...preserved, includedInTotal }
  })
}

export function legsForLaneSave(input: {
  detail: QuoteDetail
  lane: LaneDraftValues
  rateSave?: RateLaneSave
  modes: LaneModeFields
}) {
  const existing = input.detail.lanes.find((item) => item.id === input.lane.key)
  const scopeReason = input.lane.inScope ? null : "Excluded from scope"

  const fromRates = input.rateSave?.legs
  if (input.rateSave && fromRates?.length === 0) {
    const transit = transitForLaneSave({ existing })
    return [
      {
        sortOrder: 0,
        serviceType: input.modes.serviceType,
        inScope: input.modes.inScope,
        scopeReason,
        originName: input.modes.originName,
        destinationName: input.modes.destinationName,
        carrierNameSnapshot: null,
        vendorNameSnapshot: null,
        vendorCompanyId: null,
        transitDaysMin: transit.transitDaysMin,
        transitDaysMax: transit.transitDaysMax,
        rateOptionLabel: null,
        rateOptionKind: null,
        sourceRateId: null,
        isRateAlternative: false,
        fcl: input.modes.fcl,
        air: input.modes.air,
        cartage: input.modes.cartage,
        chargeLines: [],
      },
    ]
  }
  if (fromRates?.length) {
    return fromRates.map((leg, index) => ({
      sortOrder: index,
      serviceType: input.modes.serviceType,
      inScope: leg.isRateAlternative ? false : input.modes.inScope,
      scopeReason: leg.isRateAlternative ? "Rate alternative" : scopeReason,
      originName: input.modes.originName,
      destinationName: input.modes.destinationName,
      carrierNameSnapshot: leg.carrierNameSnapshot,
      vendorNameSnapshot: leg.vendorNameSnapshot,
      vendorCompanyId: leg.vendorCompanyId,
      transitDaysMin: leg.transitDaysMin,
      transitDaysMax: leg.transitDaysMax,
      rateOptionLabel: leg.rateOptionLabel,
      rateOptionKind: leg.rateOptionKind,
      sourceRateId: leg.sourceRateId,
      isRateAlternative: leg.isRateAlternative,
      fcl: input.modes.fcl,
      air: input.modes.air,
      cartage: input.modes.cartage,
      chargeLines: leg.chargeLines,
    }))
  }

  const existingLegs = existing ? orderedRateLegs(existing.legs) : []
  if (existingLegs.length === 0) {
    const transit = transitForLaneSave({ existing })
    return [
      {
        sortOrder: 0,
        serviceType: input.modes.serviceType,
        inScope: input.modes.inScope,
        scopeReason,
        originName: input.modes.originName,
        destinationName: input.modes.destinationName,
        carrierNameSnapshot: null,
        vendorNameSnapshot: null,
        vendorCompanyId: null,
        transitDaysMin: transit.transitDaysMin,
        transitDaysMax: transit.transitDaysMax,
        rateOptionLabel: null,
        rateOptionKind: null,
        sourceRateId: null,
        isRateAlternative: false,
        fcl: input.modes.fcl,
        air: input.modes.air,
        cartage: input.modes.cartage,
        chargeLines: chargeLinesForLaneSave({
          detail: input.detail,
          lane: input.lane,
        }),
      },
    ]
  }

  return existingLegs.map((leg, index) => {
    const isAlternative = Boolean(leg.isRateAlternative)
    return {
      sortOrder: index,
      serviceType: input.modes.serviceType,
      inScope: isAlternative ? false : input.modes.inScope,
      scopeReason: isAlternative ? "Rate alternative" : scopeReason,
      originName: input.modes.originName,
      destinationName: input.modes.destinationName,
      carrierNameSnapshot: leg.carrierNameSnapshot,
      vendorNameSnapshot: leg.vendorNameSnapshot,
      vendorCompanyId: leg.vendorCompanyId,
      transitDaysMin: leg.transitDaysMin,
      transitDaysMax: leg.transitDaysMax,
      rateOptionLabel: leg.rateOptionLabel,
      rateOptionKind: leg.rateOptionKind,
      sourceRateId: leg.sourceRateId ?? null,
      isRateAlternative: isAlternative,
      fcl: input.modes.fcl ?? leg.fcl,
      air: input.modes.air ?? leg.air,
      cartage: input.modes.cartage ?? leg.cartage,
      chargeLines: isAlternative
        ? preserveExistingChargeLines(leg.chargeLines, false)
        : chargeLinesForLaneSave({
            detail: input.detail,
            lane: input.lane,
          }),
    }
  })
}
