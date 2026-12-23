import type { JsonObject } from "@workspace/module-kit"
import type {
  ChargeLineRow,
  QuoteRecordRow,
  RfqRow,
} from "@workspace/db/schema/quotes"

import {
  readCargoDetails,
  readChargeLineDetails,
  readLaneDetails,
  readLegDetails,
  readQuoteDetails,
} from "./quote-details-read"
import { readFxRates } from "./quote-fx-columns"
import type {
  CargoRecord,
  ChargeLineRecord,
  LaneRecord,
  LegRecord,
  QuoteHeader,
  RfqRecord,
} from "./quote.types"

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null
}

function intOr(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isInteger(value) ? value : fallback
}

export function mapQuoteHeader(row: QuoteRecordRow): QuoteHeader {
  const details = readQuoteDetails(row.details)
  return {
    id: row.id,
    orgId: row.orgId,
    rfqId: row.rfqId,
    quoteNumber: row.quoteNumber,
    shortId: row.shortId,
    status: row.status,
    version: row.version,
    displayCurrency: row.displayCurrency,
    incoterm: details.incoterm,
    commodity: details.commodity,
    validFrom: row.validFrom,
    validTo: row.validTo,
    customerCompanyId: row.customerCompanyId,
    customerNameSnapshot: row.customerNameSnapshot,
    customerEmailSnapshot: row.customerEmailSnapshot,
    customerCompanyType: row.customerCompanyType,
    labels: row.labels ?? [],
    totalSellAmount: row.totalSellAmount,
    totalBuyAmount: row.totalBuyAmount,
    totalsAsOfVersion: row.totalsAsOfVersion,
    fxRates: readFxRates(row.fxRates),
    pricingTierId: row.pricingTierId,
    pricingTierNameSnapshot: row.pricingTierNameSnapshot,
    outcomeReason: row.outcomeReason,
    ownerUserId: row.ownerUserId,
    supersedesQuoteId: row.supersedesQuoteId,
    sentAt: row.sentAt,
    wonAt: row.wonAt,
    lostAt: row.lostAt,
    expiredAt: row.expiredAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export function mapRfq(row: RfqRow): RfqRecord {
  return {
    id: row.id,
    orgId: row.orgId,
    rfqNumber: row.rfqNumber,
    source: row.source,
    subject: row.subject,
    customerCompanyId: row.customerCompanyId,
    customerNameSnapshot: row.customerNameSnapshot,
    customerEmailSnapshot: row.customerEmailSnapshot,
    currentQuoteId: row.currentQuoteId,
  }
}

export function mapLane(quoteId: string, lane: JsonObject): LaneRecord {
  const details = readLaneDetails(lane)
  return {
    id: text(lane.id) ?? "",
    quoteId,
    sortOrder: intOr(lane.sortOrder, 0),
    primaryServiceType: text(lane.primaryServiceType),
    originName: text(lane.originName),
    originCode: text(lane.originCode),
    originCountry: details.originCountry,
    originViaName: details.originViaName,
    originViaCode: details.originViaCode,
    originViaCountry: details.originViaCountry,
    destinationName: text(lane.destinationName),
    destinationCode: text(lane.destinationCode),
    destinationCountry: details.destinationCountry,
    destinationViaName: details.destinationViaName,
    destinationViaCode: details.destinationViaCode,
    destinationViaCountry: details.destinationViaCountry,
    totalSellAmount: text(lane.totalSellAmount),
    totalBuyAmount: text(lane.totalBuyAmount),
  }
}

export function mapLeg(laneId: string, leg: JsonObject): LegRecord {
  const details = readLegDetails(leg)
  return {
    id: text(leg.id) ?? "",
    laneId,
    sortOrder: intOr(leg.sortOrder, 0),
    serviceType: text(leg.serviceType) ?? details.serviceType,
    inScope: details.inScope,
    scopeReason: details.scopeReason,
    originName: details.originName,
    originCode: details.originCode,
    originCountry: details.originCountry,
    destinationName: details.destinationName,
    destinationCode: details.destinationCode,
    destinationCountry: details.destinationCountry,
    carrierNameSnapshot: details.carrierNameSnapshot,
    vendorNameSnapshot: details.vendorNameSnapshot,
    vendorCompanyId: details.vendorCompanyId,
    sourceRateId: details.sourceRateId,
    transitDaysMin: details.transitDaysMin,
    transitDaysMax: details.transitDaysMax,
    rateOptionLabel: details.rateOptionLabel,
    rateOptionKind: details.rateOptionKind,
    isRateAlternative: details.isRateAlternative,
    fcl: details.fcl,
    air: details.air,
    cartage: details.cartage,
  }
}

export function mapCargo(laneId: string, cargo: JsonObject): CargoRecord {
  const details = readCargoDetails(cargo)
  return {
    id: text(cargo.id) ?? "",
    laneId,
    cargoType: details.cargoType,
    containerType: details.containerType,
    pieces: details.pieces,
    weightKg: details.weightKg,
    volumeCbm: details.volumeCbm,
    chargeableWeightKg: details.chargeableWeightKg,
    isHazmat: details.isHazmat,
    notes: details.notes,
  }
}

export function mapChargeLine(row: ChargeLineRow): ChargeLineRecord {
  const details = readChargeLineDetails(row.details)
  return {
    id: row.id,
    quoteId: row.quoteId,
    legId: details.legId,
    sortOrder: row.sortOrder,
    code: row.code,
    name: row.name,
    kind: row.kind,
    currency: row.currency,
    buyAmount: row.buyAmount,
    sellAmount: row.sellAmount,
    quantity: details.quantity,
    unit: details.unit,
    calcMethod: details.calcMethod,
    isBaseFreight: details.isBaseFreight,
    includedInTotal: row.includedInTotal,
    containerType: details.containerType,
    fromRate: details.fromRate,
    marginMode: row.marginMode,
    marginValue: row.marginValue,
    marginSource: row.marginSource,
    pricingTierId: row.pricingTierId,
    sourceChargeId: row.sourceChargeId,
  }
}
