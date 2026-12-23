import type { JsonObject } from "@workspace/module-kit"

import type {
  ChargeLineRecord,
  ChargeLineWrite,
  QuoteDetail,
  SaveDraftInput,
} from "./quote.types"

export type QuoteHistoryListItem = {
  id: string
  quoteId: string
  type: string
  actorUserId: string | null
  payload: Record<string, unknown> | null
  createdAt: Date
  canRestore: boolean
}

export type RestoreHistoryMode = "copy" | "replace"

export type RestoreHistoryInput = {
  orgId: string
  quoteId: string
  historyId: string
  actorUserId: string
  mode: RestoreHistoryMode
}

function toIso(value: Date | string | null | undefined): string | null {
  if (value == null) return null
  if (value instanceof Date) return value.toISOString()
  return value
}

export function detailToSnapshot(detail: QuoteDetail): JsonObject {
  return JSON.parse(JSON.stringify(detail)) as JsonObject
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function chargeToWrite(line: ChargeLineRecord, index: number): ChargeLineWrite {
  return {
    sortOrder: line.sortOrder ?? index,
    code: line.code,
    name: line.name,
    kind: line.kind,
    currency: line.currency,
    buyAmount: line.buyAmount,
    sellAmount: line.sellAmount,
    quantity: line.quantity,
    unit: line.unit,
    calcMethod: line.calcMethod,
    isBaseFreight: line.isBaseFreight,
    includedInTotal: line.includedInTotal,
    containerType: line.containerType,
    fromRate: line.fromRate,
    marginMode: line.marginMode,
    marginValue: line.marginValue,
    marginSource: line.marginSource,
    pricingTierId: line.pricingTierId,
    sourceChargeId: line.sourceChargeId,
  }
}

export function snapshotToQuoteDetail(snapshot: unknown): QuoteDetail | null {
  const root = asRecord(snapshot)
  if (!root) return null
  const quote = asRecord(root.quote)
  const rfq = asRecord(root.rfq)
  if (!quote || !rfq || typeof quote.id !== "string") return null
  return snapshot as QuoteDetail
}

export function snapshotToSaveDraft(
  orgId: string,
  quoteId: string,
  snapshot: QuoteDetail
): Omit<SaveDraftInput, "totalSellAmount" | "totalBuyAmount"> {
  return {
    orgId,
    quoteId,
    subject: snapshot.rfq.subject,
    incoterm: snapshot.quote.incoterm,
    commodity: snapshot.quote.commodity,
    displayCurrency: snapshot.quote.displayCurrency,
    validFrom: toIso(snapshot.quote.validFrom as Date | string | null),
    validTo: toIso(snapshot.quote.validTo as Date | string | null),
    customerCompanyId: snapshot.quote.customerCompanyId,
    customerNameSnapshot: snapshot.quote.customerNameSnapshot,
    customerEmailSnapshot: snapshot.quote.customerEmailSnapshot,
    customerCompanyType: snapshot.quote.customerCompanyType,
    labels: snapshot.quote.labels ?? [],
    lanes: snapshot.lanes.map((lane, laneIndex) => ({
      sortOrder: lane.sortOrder ?? laneIndex,
      primaryServiceType: lane.primaryServiceType,
      originName: lane.originName,
      originCode: lane.originCode,
      originCountry: lane.originCountry,
      originViaName: lane.originViaName,
      originViaCode: lane.originViaCode,
      originViaCountry: lane.originViaCountry,
      destinationName: lane.destinationName,
      destinationCode: lane.destinationCode,
      destinationCountry: lane.destinationCountry,
      destinationViaName: lane.destinationViaName,
      destinationViaCode: lane.destinationViaCode,
      destinationViaCountry: lane.destinationViaCountry,
      cargos: (lane.cargos ?? []).map((cargo) => ({
        cargoType: cargo.cargoType,
        containerType: cargo.containerType,
        pieces: cargo.pieces,
        weightKg: cargo.weightKg,
        volumeCbm: cargo.volumeCbm,
        chargeableWeightKg: cargo.chargeableWeightKg,
        isHazmat: cargo.isHazmat,
        notes: cargo.notes,
      })),
      legs: (lane.legs ?? []).map((leg, legIndex) => ({
        sortOrder: leg.sortOrder ?? legIndex,
        serviceType: leg.serviceType,
        inScope: leg.inScope,
        scopeReason: leg.scopeReason,
        originName: leg.originName,
        originCode: leg.originCode,
        originCountry: leg.originCountry,
        destinationName: leg.destinationName,
        destinationCode: leg.destinationCode,
        destinationCountry: leg.destinationCountry,
        carrierNameSnapshot: leg.carrierNameSnapshot,
        vendorNameSnapshot: leg.vendorNameSnapshot,
        vendorCompanyId: leg.vendorCompanyId,
        sourceRateId: leg.sourceRateId,
        transitDaysMin: leg.transitDaysMin,
        transitDaysMax: leg.transitDaysMax,
        rateOptionLabel: leg.rateOptionLabel,
        rateOptionKind: leg.rateOptionKind,
        isRateAlternative: leg.isRateAlternative,
        fcl: leg.fcl,
        air: leg.air,
        cartage: leg.cartage,
        chargeLines: (leg.chargeLines ?? []).map(chargeToWrite),
      })),
    })),
    chargeLines: (snapshot.chargeLines ?? []).map(chargeToWrite),
    actorUserId: null,
  }
}

export function snapshotMeta(snapshot: QuoteDetail): {
  status: string
  ownerUserId: string | null
  pricingTierId: string | null
  pricingTierNameSnapshot: string | null
} {
  return {
    status: snapshot.quote.status,
    ownerUserId: snapshot.quote.ownerUserId,
    pricingTierId: snapshot.quote.pricingTierId,
    pricingTierNameSnapshot: snapshot.quote.pricingTierNameSnapshot,
  }
}
