import type {
  CargoRow,
  ChargeLineRow,
  LaneRow,
  LegAirRow,
  LegCartageRow,
  LegFclRow,
  LegRow,
  QuoteRecordRow,
  RfqRow,
} from "@workspace/db/schema/quotes"

import type {
  CargoRecord,
  ChargeLineRecord,
  LaneRecord,
  LegAirRecord,
  LegCartageRecord,
  LegFclRecord,
  LegRecord,
  QuoteHeader,
  RfqRecord,
} from "./quote.types"

export function mapQuoteHeader(row: QuoteRecordRow): QuoteHeader {
  return {
    id: row.id,
    orgId: row.orgId,
    rfqId: row.rfqId,
    quoteNumber: row.quoteNumber,
    shortId: row.shortId,
    status: row.status,
    version: row.version,
    displayCurrency: row.displayCurrency,
    incoterm: row.incoterm,
    commodity: row.commodity,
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

export function mapLane(row: LaneRow): LaneRecord {
  return {
    id: row.id,
    quoteId: row.quoteId,
    sortOrder: row.sortOrder,
    primaryServiceType: row.primaryServiceType,
    originName: row.originName,
    originCode: row.originCode,
    originCountry: row.originCountry,
    originViaName: row.originViaName,
    originViaCode: row.originViaCode,
    originViaCountry: row.originViaCountry,
    destinationName: row.destinationName,
    destinationCode: row.destinationCode,
    destinationCountry: row.destinationCountry,
    destinationViaName: row.destinationViaName,
    destinationViaCode: row.destinationViaCode,
    destinationViaCountry: row.destinationViaCountry,
    totalSellAmount: row.totalSellAmount,
    totalBuyAmount: row.totalBuyAmount,
  }
}

export function mapLegBase(row: LegRow): Omit<LegRecord, "fcl" | "air" | "cartage"> {
  return {
    id: row.id,
    laneId: row.laneId,
    sortOrder: row.sortOrder,
    serviceType: row.serviceType,
    inScope: row.inScope,
    scopeReason: row.scopeReason,
    originName: row.originName,
    originCode: row.originCode,
    originCountry: row.originCountry,
    destinationName: row.destinationName,
    destinationCode: row.destinationCode,
    destinationCountry: row.destinationCountry,
    carrierNameSnapshot: row.carrierNameSnapshot,
    vendorNameSnapshot: row.vendorNameSnapshot,
    vendorCompanyId: row.vendorCompanyId,
    sourceRateId: row.sourceRateId,
    transitDaysMin: row.transitDaysMin,
    transitDaysMax: row.transitDaysMax,
    rateOptionLabel: row.rateOptionLabel,
    rateOptionKind: row.rateOptionKind,
    isRateAlternative: row.isRateAlternative,
  }
}

export function mapCargo(row: CargoRow): CargoRecord {
  return {
    id: row.id,
    laneId: row.laneId,
    cargoType: row.cargoType,
    containerType: row.containerType,
    pieces: row.pieces,
    weightKg: row.weightKg,
    volumeCbm: row.volumeCbm,
    chargeableWeightKg: row.chargeableWeightKg,
    isHazmat: row.isHazmat,
    notes: row.notes,
  }
}

export function mapChargeLine(row: ChargeLineRow): ChargeLineRecord {
  return {
    id: row.id,
    quoteId: row.quoteId,
    legId: row.legId,
    sortOrder: row.sortOrder,
    code: row.code,
    name: row.name,
    kind: row.kind,
    currency: row.currency,
    buyAmount: row.buyAmount,
    sellAmount: row.sellAmount,
    quantity: row.quantity,
    unit: row.unit,
    calcMethod: row.calcMethod,
    isBaseFreight: row.isBaseFreight,
    includedInTotal: row.includedInTotal,
    marginMode: row.marginMode,
    marginValue: row.marginValue,
    marginSource: row.marginSource,
    pricingTierId: row.pricingTierId,
    sourceChargeId: row.sourceChargeId,
  }
}

export function mapFcl(row: LegFclRow): LegFclRecord {
  return {
    containerType: row.containerType,
    containerQty: row.containerQty,
    freeDays: row.freeDays,
    demurrageNotes: row.demurrageNotes,
  }
}

export function mapAir(row: LegAirRow): LegAirRecord {
  return {
    airlineCode: row.airlineCode,
    flightNumber: row.flightNumber,
    chargeableWeightKg: row.chargeableWeightKg,
    volumeWeightKg: row.volumeWeightKg,
    uldType: row.uldType,
  }
}

export function mapCartage(row: LegCartageRow): LegCartageRecord {
  return {
    vehicleType: row.vehicleType,
    waitingHours: row.waitingHours,
    distanceKm: row.distanceKm,
    pickupWindow: row.pickupWindow,
  }
}
