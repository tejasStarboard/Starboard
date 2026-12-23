import { quoteStatusCapabilities } from "@workspace/quotes"

import type {
  ApplyOfferInput,
  ChargeLineWrite,
  LaneWrite,
  QuoteDao,
  QuoteDetail,
  SaveDraftInput,
} from "../dao/quote.dao"
import { QuoteServiceError } from "./quote-service-error"

function detailToLaneWrites(detail: QuoteDetail): LaneWrite[] {
  return detail.lanes.map((lane) => ({
    sortOrder: lane.sortOrder,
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
    cargos: lane.cargos.map((cargo) => ({
      cargoType: cargo.cargoType,
      containerType: cargo.containerType,
      pieces: cargo.pieces,
      weightKg: cargo.weightKg,
      volumeCbm: cargo.volumeCbm,
      chargeableWeightKg: cargo.chargeableWeightKg,
      isHazmat: cargo.isHazmat,
      notes: cargo.notes,
    })),
    legs: lane.legs.map((leg) => ({
      sortOrder: leg.sortOrder,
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
      chargeLines: leg.chargeLines.map((line): ChargeLineWrite => ({
        sortOrder: line.sortOrder,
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
      })),
    })),
  }))
}

function detailToQuoteLevelCharges(detail: QuoteDetail): ChargeLineWrite[] {
  return detail.chargeLines.map((line) => ({
    sortOrder: line.sortOrder,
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
  }))
}

export async function applyOfferToQuote(
  dao: QuoteDao,
  saveDraft: (
    input: Omit<SaveDraftInput, "totalSellAmount" | "totalBuyAmount">
  ) => Promise<QuoteDetail>,
  input: ApplyOfferInput
): Promise<QuoteDetail> {
  const existing = await dao.getDetail(input.orgId, input.quoteId)
  if (!existing) {
    throw new QuoteServiceError("not_found", "Quote not found")
  }
  if (!quoteStatusCapabilities(existing.quote.status).editable) {
    throw new QuoteServiceError(
      "not_editable",
      `Quote status ${existing.quote.status} is not editable`
    )
  }

  const lanes = detailToLaneWrites(existing)
  const offerLines = input.chargeLines

  if (lanes.length === 0) {
    lanes.push({
      sortOrder: 0,
      primaryServiceType: "fcl",
      originName: input.originName ?? null,
      destinationName: input.destinationName ?? null,
      cargos: [],
      legs: [
        {
          sortOrder: 0,
          serviceType: "fcl",
          inScope: true,
          originName: input.originName ?? null,
          destinationName: input.destinationName ?? null,
          carrierNameSnapshot: input.carrierName ?? null,
          vendorNameSnapshot: input.vendorName ?? null,
          sourceRateId: input.sourceRateId,
          transitDaysMin: input.transitDaysMin ?? null,
          transitDaysMax: input.transitDaysMax ?? null,
          fcl: null,
          air: null,
          cartage: null,
          chargeLines: offerLines,
        },
      ],
    })
  } else {
    const lane = lanes[0]!
    if (input.originName) lane.originName = input.originName
    if (input.destinationName) lane.destinationName = input.destinationName

    if (lane.legs.length === 0) {
      lane.legs.push({
        sortOrder: 0,
        serviceType: lane.primaryServiceType ?? "fcl",
        inScope: true,
        originName: input.originName ?? lane.originName ?? null,
        destinationName: input.destinationName ?? lane.destinationName ?? null,
        carrierNameSnapshot: input.carrierName ?? null,
        vendorNameSnapshot: input.vendorName ?? null,
        sourceRateId: input.sourceRateId,
        transitDaysMin: input.transitDaysMin ?? null,
        transitDaysMax: input.transitDaysMax ?? null,
        fcl: null,
        air: null,
        cartage: null,
        chargeLines: offerLines,
      })
    } else {
      const leg =
        lane.legs.find((item) => !item.isRateAlternative) ?? lane.legs[0]!
      leg.carrierNameSnapshot =
        input.carrierName ?? leg.carrierNameSnapshot ?? null
      leg.vendorNameSnapshot =
        input.vendorName ?? leg.vendorNameSnapshot ?? null
      leg.sourceRateId = input.sourceRateId
      leg.transitDaysMin = input.transitDaysMin ?? leg.transitDaysMin ?? null
      leg.transitDaysMax = input.transitDaysMax ?? leg.transitDaysMax ?? null
      if (input.originName) leg.originName = input.originName
      if (input.destinationName) leg.destinationName = input.destinationName
      leg.chargeLines = offerLines
    }
  }

  return saveDraft({
    orgId: input.orgId,
    quoteId: input.quoteId,
    subject: existing.rfq.subject,
    incoterm: existing.quote.incoterm,
    commodity: existing.quote.commodity,
    displayCurrency: existing.quote.displayCurrency,
    customerCompanyId: existing.quote.customerCompanyId,
    customerNameSnapshot: existing.quote.customerNameSnapshot,
    customerEmailSnapshot: existing.quote.customerEmailSnapshot,
    customerCompanyType: existing.quote.customerCompanyType,
    labels: existing.quote.labels ?? [],
    validFrom: existing.quote.validFrom,
    validTo: existing.quote.validTo,
    lanes,
    chargeLines: detailToQuoteLevelCharges(existing),
    actorUserId: input.actorUserId ?? null,
  })
}
