import {
  formatAmount,
  formatQuantity,
  lineAmounts,
  parseNumeric,
} from "@workspace/quotes"

import {
  chargeTypeToCalc,
  type AddChargeDraft,
} from "@/components/rates/add-charge-dialog"
import type { ManualRateDraft } from "@/components/rates/manual-rate-dialog"
import type { SelectedRateOffer } from "@/components/rates/rate-search-sheet"
import type { ChargeLine, RateOffer } from "@/lib/quotes-api"
import { rateDedupKey } from "@/lib/rate-dedup-key"

export type ChargeGroup = "ORIGIN" | "DESTINATION" | "GLOBALS"

export type RateOptionKind = "contract" | "spot" | "manual" | "sourced"

export type ChargeLineDraft = {
  key: string
  id: string | null
  name: string
  kind: string
  currency: string
  buyAmount: string
  sellAmount: string
  quantity: string
  unit: string
  calcMethod: string
  isBaseFreight: boolean
  includedInTotal: boolean
  split: boolean
  containerLabel: string
  group: ChargeGroup | null
  source: "rate" | "manual" | "existing"
}

export type RateOption = {
  id: string
  label: string
  kind: RateOptionKind
  carrierName: string | null
  vendorName: string | null
  vendorCompanyId: string | null
  origin: string | null
  destination: string | null
  transitDaysMin: string
  transitDaysMax: string
  /** Set when this option came from a listed rate. */
  dedupKey: string | null
  lines: ChargeLineDraft[]
}

export const GROUP_ORDER: Array<ChargeGroup | null> = [
  null,
  "ORIGIN",
  "DESTINATION",
  "GLOBALS",
]

export function groupForKind(kind: string): ChargeGroup | null {
  switch (kind) {
    case "freight":
      return null
    case "surcharge":
      return "ORIGIN"
    case "accessorial":
      return "DESTINATION"
    default:
      return "GLOBALS"
  }
}

export function toDraft(line: ChargeLine): ChargeLineDraft {
  return {
    key: line.id,
    id: line.id,
    name: line.name,
    kind: line.kind,
    currency: line.currency,
    buyAmount: formatAmount(line.buyAmount),
    sellAmount: formatAmount(line.sellAmount),
    quantity: formatQuantity(line.quantity),
    unit: line.unit ?? "Per Eq",
    calcMethod: line.calcMethod || "flat",
    isBaseFreight: line.isBaseFreight,
    includedInTotal: line.includedInTotal,
    split: false,
    containerLabel: line.containerType?.trim() || "—",
    group: groupForKind(line.kind),
    source: line.fromRate ? "rate" : "existing",
  }
}

function organizationToGroup(
  organization: AddChargeDraft["organization"]
): ChargeGroup | null {
  switch (organization) {
    case "freight":
      return null
    case "origin":
      return "ORIGIN"
    case "destination":
      return "DESTINATION"
    case "globals":
      return "GLOBALS"
  }
}

export function createLineFromChargeDraft(
  draft: AddChargeDraft
): ChargeLineDraft {
  const calc = chargeTypeToCalc(draft.chargeType)
  return {
    key: crypto.randomUUID(),
    id: null,
    name: draft.name,
    kind: calc.kind,
    currency: draft.currency,
    buyAmount: formatAmount(draft.rate),
    sellAmount: formatAmount(draft.rate),
    quantity: formatQuantity(draft.minQty),
    unit: calc.unit,
    calcMethod: calc.calcMethod,
    isBaseFreight: draft.organization === "freight",
    includedInTotal: draft.includedInTotal,
    split: false,
    containerLabel: draft.equipmentType ?? "—",
    group: organizationToGroup(draft.organization),
    source: "manual",
  }
}

function groupToOrganization(
  group: ChargeGroup | null,
  isBaseFreight: boolean
): AddChargeDraft["organization"] {
  if (isBaseFreight || group == null) return "freight"
  switch (group) {
    case "ORIGIN":
      return "origin"
    case "DESTINATION":
      return "destination"
    case "GLOBALS":
      return "globals"
  }
}

function unitToChargeType(
  unit: string,
  calcMethod: string
): AddChargeDraft["chargeType"] {
  if (calcMethod === "flat" || unit === "Flat") return "flat"
  switch (unit) {
    case "Per Eq":
      return "per_container"
    case "Per TEU":
      return "per_teu"
    case "Per B/L":
      return "per_bl"
    case "Per Day":
      return "per_day"
    case "Per Hour":
      return "per_hour"
    case "Per Occurrence":
      return "per_occurrence"
    default:
      return "per_container"
  }
}

export function draftFromLine(line: ChargeLineDraft): AddChargeDraft {
  return {
    name: line.name,
    organization: groupToOrganization(line.group, line.isBaseFreight),
    chargeType: unitToChargeType(line.unit, line.calcMethod),
    currency: line.currency,
    equipmentType: line.containerLabel === "—" ? null : line.containerLabel,
    rate: formatAmount(line.buyAmount),
    freeQty: "",
    minQty: formatQuantity(line.quantity),
    maxQty: "",
    includedInTotal: line.includedInTotal,
  }
}

export function applyDraftToLine(
  line: ChargeLineDraft,
  draft: AddChargeDraft
): ChargeLineDraft {
  const next = createLineFromChargeDraft(draft)
  return {
    ...line,
    name: next.name,
    kind: next.kind,
    currency: next.currency,
    buyAmount: next.buyAmount,
    sellAmount: next.sellAmount,
    quantity: next.quantity,
    unit: next.unit,
    calcMethod: next.calcMethod,
    isBaseFreight: next.isBaseFreight,
    includedInTotal: next.includedInTotal,
    containerLabel: next.containerLabel,
    group: next.group,
  }
}

export function createManualOption(input: {
  currency: string
  origin?: string | null
  destination?: string | null
  lines?: ChargeLineDraft[]
  label?: string
  carrierName?: string | null
  vendorName?: string | null
  vendorCompanyId?: string | null
  kind?: RateOptionKind
  transitDaysMin?: string
  transitDaysMax?: string
}): RateOption {
  return {
    id: crypto.randomUUID(),
    label: input.label ?? "Manual",
    kind: input.kind ?? "manual",
    carrierName: input.carrierName ?? null,
    vendorName: input.vendorName ?? null,
    vendorCompanyId: input.vendorCompanyId ?? null,
    origin: input.origin ?? null,
    destination: input.destination ?? null,
    transitDaysMin: input.transitDaysMin ?? "",
    transitDaysMax: input.transitDaysMax ?? "",
    dedupKey: null,
    lines: input.lines ?? [],
  }
}

function offerLinesToDrafts(
  offer: RateOffer,
  fallbackCurrency: string
): ChargeLineDraft[] {
  if (offer.chargeLines.length === 0) {
    return [
      {
        key: crypto.randomUUID(),
        id: null,
        name: "Ocean Freight",
        kind: "freight",
        currency: offer.currency || fallbackCurrency,
        buyAmount: formatAmount(offer.buyAmount),
        sellAmount: formatAmount(offer.buyAmount),
        quantity: "1",
        unit: "Per Eq",
        calcMethod: "flat",
        isBaseFreight: true,
        includedInTotal: true,
        split: false,
        containerLabel: "—",
        group: null,
        source: "rate",
      },
    ]
  }

  return offer.chargeLines.map((line, index) => {
    const kind = line.kind ?? (line.isBaseFreight ? "freight" : "surcharge")
    return {
      key: crypto.randomUUID(),
      id: null,
      name: line.name,
      kind,
      currency: line.currency || offer.currency || fallbackCurrency,
      buyAmount: formatAmount(line.buyAmount),
      sellAmount: formatAmount(line.sellAmount ?? line.buyAmount),
      quantity: formatQuantity(line.quantity ?? 1),
      unit: line.unit ?? "Per Eq",
      calcMethod: "per_unit",
      isBaseFreight: Boolean(line.isBaseFreight) || index === 0,
      includedInTotal: true,
      split: false,
      containerLabel: line.containerType ?? "—",
      group: groupForKind(kind),
      source: "rate" as const,
    }
  })
}

export function createOptionFromOffer(
  offer: SelectedRateOffer,
  currency: string,
  existing: RateOption[]
): RateOption {
  const baseLabel =
    offer.carrierName?.trim() ||
    offer.vendorName?.trim() ||
    (offer.rateKind === "spot" ? "Spot" : "Contract")
  return {
    id: crypto.randomUUID(),
    label: uniqueOptionLabel(baseLabel, existing),
    kind: offer.rateKind,
    carrierName: offer.carrierName,
    vendorName: offer.vendorName ?? null,
    vendorCompanyId: null,
    origin: offer.origin,
    destination: offer.destination,
    transitDaysMin:
      offer.transitDaysMin != null ? String(offer.transitDaysMin) : "",
    transitDaysMax:
      offer.transitDaysMax != null ? String(offer.transitDaysMax) : "",
    dedupKey: rateDedupKey(offer),
    lines: offerLinesToDrafts(offer, currency),
  }
}

function manualFreightLine(input: {
  currency: string
  buyAmount: string
  quantity: string
  flat: boolean
  equipmentType: string | null
}): ChargeLineDraft {
  const amount = formatAmount(input.buyAmount)
  return {
    key: crypto.randomUUID(),
    id: null,
    name: "Ocean Freight",
    kind: "freight",
    currency: input.currency,
    buyAmount: amount,
    sellAmount: amount,
    quantity: input.quantity,
    unit: input.flat ? "Flat" : "Per Eq",
    calcMethod: input.flat ? "flat" : "per_unit",
    isBaseFreight: true,
    includedInTotal: true,
    split: false,
    containerLabel: input.equipmentType || "—",
    group: null,
    source: "manual",
  }
}

export function createOptionFromManual(
  draft: ManualRateDraft,
  origin: string | null,
  destination: string | null,
  existing: RateOption[]
): RateOption {
  const label = uniqueOptionLabel(
    draft.carrier.trim() || draft.vendor.trim() || "Manual",
    existing
  )
  return createManualOption({
    currency: draft.currency,
    origin,
    destination,
    carrierName: draft.carrier.trim() || draft.vendor.trim() || null,
    vendorName: draft.vendor.trim() || null,
    vendorCompanyId: draft.vendorCompanyId ?? null,
    label,
    lines: draft.flatRate
      ? [
          manualFreightLine({
            currency: draft.currency,
            buyAmount: draft.buyAmount,
            quantity: "1",
            flat: true,
            equipmentType: null,
          }),
        ]
      : draft.equipmentRates.map((rate) =>
          manualFreightLine({
            currency: draft.currency,
            buyAmount: rate.buyAmount,
            quantity: formatQuantity(rate.quantity),
            flat: false,
            equipmentType: rate.equipmentType,
          })
        ),
  })
}

export function seedOptions(input: {
  lines: ChargeLine[]
  currency: string
  origin?: string | null
  destination?: string | null
  carrierName?: string | null
  transitDaysMin?: number | null
  transitDaysMax?: number | null
}): RateOption[] {
  const drafts = input.lines.map(toDraft)
  const transitDaysMin =
    input.transitDaysMin != null ? String(input.transitDaysMin) : ""
  const transitDaysMax =
    input.transitDaysMax != null ? String(input.transitDaysMax) : ""
  if (drafts.length === 0) {
    return []
  }

  const carrier = input.carrierName?.trim()
  if (carrier) {
    return [
      {
        id: crypto.randomUUID(),
        label: carrier,
        kind: "contract",
        carrierName: carrier,
        vendorName: null,
        vendorCompanyId: null,
        origin: input.origin ?? null,
        destination: input.destination ?? null,
        transitDaysMin,
        transitDaysMax,
        dedupKey: null,
        lines: drafts,
      },
    ]
  }

  return [
    createManualOption({
      currency: input.currency,
      origin: input.origin,
      destination: input.destination,
      lines: drafts,
      label: "Manual",
      transitDaysMin,
      transitDaysMax,
    }),
  ]
}

export function lineQuantity(line: ChargeLineDraft): number {
  return Math.max(parseNumeric(line.quantity), 0)
}

function draftAmounts(line: ChargeLineDraft) {
  return lineAmounts({
    currency: line.currency,
    buyAmount: parseNumeric(line.buyAmount),
    sellAmount: parseNumeric(line.sellAmount),
    quantity: lineQuantity(line),
    calcMethod: "per_unit",
    includedInTotal: line.includedInTotal,
  })
}

/** Row totals always scale by Qty so the Qty column drives Total Buy / Sell. */
export function lineTotalBuy(line: ChargeLineDraft): number {
  return draftAmounts(line).buy
}

export function lineTotalSell(line: ChargeLineDraft): number {
  return draftAmounts(line).sell
}

export function lineUnitCost(line: ChargeLineDraft): number {
  return parseNumeric(line.buyAmount)
}

function uniqueOptionLabel(base: string, existing: RateOption[]): string {
  const taken = new Set(existing.map((option) => option.label))
  if (!taken.has(base)) return base
  let i = 2
  while (taken.has(`${base} ${i}`)) i += 1
  return `${base} ${i}`
}
