import {
  cargos,
  chargeLines,
  lanes,
  legAir,
  legCartage,
  legFcl,
  legs,
  quoteRecords,
  rfqs,
} from "@workspace/db/schema/quotes"
import { eq } from "drizzle-orm"

import { snapshotToSaveDraft } from "./quote-history"
import { parseOptionalDate, type TxLike } from "./quote-tx"
import type {
  ChargeLineWrite,
  LaneWrite,
  QuoteDetail,
} from "./quote.types"

type ChargeInsert = ChargeLineWrite & { quoteId: string; legId: string | null }

async function insertChargeLine(tx: TxLike, line: ChargeInsert) {
  await tx.insert(chargeLines).values({
    quoteId: line.quoteId,
    legId: line.legId,
    sortOrder: line.sortOrder,
    code: line.code ?? null,
    name: line.name,
    kind: line.kind ?? "surcharge",
    currency: line.currency,
    buyAmount: line.buyAmount ?? null,
    sellAmount: line.sellAmount ?? null,
    quantity: line.quantity ?? null,
    unit: line.unit ?? null,
    calcMethod: line.calcMethod ?? "flat",
    isBaseFreight: line.isBaseFreight ?? false,
    includedInTotal: line.includedInTotal ?? true,
    marginMode: line.marginMode ?? null,
    marginValue: line.marginValue ?? null,
    marginSource: line.marginSource ?? null,
    pricingTierId: line.pricingTierId ?? null,
    sourceChargeId: line.sourceChargeId ?? null,
  })
}

export async function replaceQuoteContent(
  tx: TxLike,
  quoteId: string,
  laneWrites: LaneWrite[],
  quoteChargeLines: ChargeLineWrite[]
) {
  await tx.delete(chargeLines).where(eq(chargeLines.quoteId, quoteId))
  await tx.delete(lanes).where(eq(lanes.quoteId, quoteId))

  for (const lane of laneWrites) {
    const [laneRow] = await tx
      .insert(lanes)
      .values({
        quoteId,
        sortOrder: lane.sortOrder,
        primaryServiceType: lane.primaryServiceType ?? null,
        originName: lane.originName ?? null,
        originCode: lane.originCode ?? null,
        originCountry: lane.originCountry ?? null,
        originViaName: lane.originViaName ?? null,
        originViaCode: lane.originViaCode ?? null,
        originViaCountry: lane.originViaCountry ?? null,
        destinationName: lane.destinationName ?? null,
        destinationCode: lane.destinationCode ?? null,
        destinationCountry: lane.destinationCountry ?? null,
        destinationViaName: lane.destinationViaName ?? null,
        destinationViaCode: lane.destinationViaCode ?? null,
        destinationViaCountry: lane.destinationViaCountry ?? null,
      })
      .returning()

    if (!laneRow) throw new Error("failed to insert lane")

    for (const cargo of lane.cargos) {
      await tx.insert(cargos).values({
        laneId: laneRow.id,
        cargoType: cargo.cargoType ?? null,
        containerType: cargo.containerType ?? null,
        pieces: cargo.pieces ?? null,
        weightKg: cargo.weightKg ?? null,
        volumeCbm: cargo.volumeCbm ?? null,
        chargeableWeightKg: cargo.chargeableWeightKg ?? null,
        isHazmat: cargo.isHazmat ?? false,
        notes: cargo.notes ?? null,
      })
    }

    for (const leg of lane.legs) {
      const [legRow] = await tx
        .insert(legs)
        .values({
          laneId: laneRow.id,
          sortOrder: leg.sortOrder,
          serviceType: leg.serviceType ?? null,
          inScope: leg.inScope ?? true,
          scopeReason: leg.scopeReason ?? null,
          originName: leg.originName ?? null,
          originCode: leg.originCode ?? null,
          originCountry: leg.originCountry ?? null,
          destinationName: leg.destinationName ?? null,
          destinationCode: leg.destinationCode ?? null,
          destinationCountry: leg.destinationCountry ?? null,
          carrierNameSnapshot: leg.carrierNameSnapshot ?? null,
          vendorNameSnapshot: leg.vendorNameSnapshot ?? null,
          vendorCompanyId: leg.vendorCompanyId ?? null,
          sourceRateId: leg.sourceRateId ?? null,
          transitDaysMin: leg.transitDaysMin ?? null,
          transitDaysMax: leg.transitDaysMax ?? null,
          rateOptionLabel: leg.rateOptionLabel ?? null,
          rateOptionKind: leg.rateOptionKind ?? null,
          isRateAlternative: leg.isRateAlternative ?? false,
        })
        .returning()

      if (!legRow) throw new Error("failed to insert leg")

      if (leg.fcl) {
        await tx.insert(legFcl).values({
          legId: legRow.id,
          containerType: leg.fcl.containerType ?? null,
          containerQty: leg.fcl.containerQty ?? null,
          freeDays: leg.fcl.freeDays ?? null,
          demurrageNotes: leg.fcl.demurrageNotes ?? null,
        })
      }
      if (leg.air) {
        await tx.insert(legAir).values({
          legId: legRow.id,
          airlineCode: leg.air.airlineCode ?? null,
          flightNumber: leg.air.flightNumber ?? null,
          chargeableWeightKg: leg.air.chargeableWeightKg ?? null,
          volumeWeightKg: leg.air.volumeWeightKg ?? null,
          uldType: leg.air.uldType ?? null,
        })
      }
      if (leg.cartage) {
        await tx.insert(legCartage).values({
          legId: legRow.id,
          vehicleType: leg.cartage.vehicleType ?? null,
          waitingHours: leg.cartage.waitingHours ?? null,
          distanceKm: leg.cartage.distanceKm ?? null,
          pickupWindow: leg.cartage.pickupWindow ?? null,
        })
      }

      for (const line of leg.chargeLines) {
        await insertChargeLine(tx, {
          ...line,
          quoteId,
          legId: legRow.id,
        })
      }
    }
  }

  for (const line of quoteChargeLines) {
    await insertChargeLine(tx, { ...line, quoteId, legId: null })
  }
}

export async function copyQuoteTree(
  tx: TxLike,
  quoteId: string,
  source: QuoteDetail
) {
  for (const lane of source.lanes) {
    const [laneRow] = await tx
      .insert(lanes)
      .values({
        quoteId,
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
        totalSellAmount: lane.totalSellAmount,
        totalBuyAmount: lane.totalBuyAmount,
      })
      .returning()
    if (!laneRow) continue

    for (const cargo of lane.cargos) {
      await tx.insert(cargos).values({
        laneId: laneRow.id,
        cargoType: cargo.cargoType,
        containerType: cargo.containerType,
        pieces: cargo.pieces,
        weightKg: cargo.weightKg,
        volumeCbm: cargo.volumeCbm,
        chargeableWeightKg: cargo.chargeableWeightKg,
        isHazmat: cargo.isHazmat,
        notes: cargo.notes,
      })
    }

    for (const leg of lane.legs) {
      const [legRow] = await tx
        .insert(legs)
        .values({
          laneId: laneRow.id,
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
        })
        .returning()
      if (!legRow) continue

      if (leg.fcl) {
        await tx.insert(legFcl).values({
          legId: legRow.id,
          ...leg.fcl,
        })
      }
      if (leg.air) {
        await tx.insert(legAir).values({
          legId: legRow.id,
          ...leg.air,
        })
      }
      if (leg.cartage) {
        await tx.insert(legCartage).values({
          legId: legRow.id,
          ...leg.cartage,
        })
      }

      for (const line of leg.chargeLines) {
        await tx.insert(chargeLines).values({
          quoteId,
          legId: legRow.id,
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
          marginMode: line.marginMode,
          marginValue: line.marginValue,
          marginSource: line.marginSource,
          pricingTierId: line.pricingTierId,
          sourceChargeId: line.sourceChargeId,
        })
      }
    }
  }

  for (const line of source.chargeLines) {
    await tx.insert(chargeLines).values({
      quoteId,
      legId: null,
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
      marginMode: line.marginMode,
      marginValue: line.marginValue,
      marginSource: line.marginSource,
      pricingTierId: line.pricingTierId,
      sourceChargeId: line.sourceChargeId,
    })
  }
}

export async function writeSnapshotContent(
  tx: TxLike,
  quoteId: string,
  snapshot: QuoteDetail
) {
  const save = snapshotToSaveDraft(snapshot.quote.orgId, quoteId, snapshot)

  await tx
    .update(quoteRecords)
    .set({
      displayCurrency: save.displayCurrency ?? snapshot.quote.displayCurrency,
      incoterm: save.incoterm ?? null,
      commodity: save.commodity ?? null,
      validFrom: parseOptionalDate(save.validFrom),
      validTo: parseOptionalDate(save.validTo),
      customerCompanyId: save.customerCompanyId ?? null,
      customerNameSnapshot: save.customerNameSnapshot ?? null,
      customerEmailSnapshot: save.customerEmailSnapshot ?? null,
      customerCompanyType: save.customerCompanyType ?? null,
      labels: save.labels ?? [],
      totalSellAmount: snapshot.quote.totalSellAmount,
      totalBuyAmount: snapshot.quote.totalBuyAmount,
      updatedAt: new Date(),
    })
    .where(eq(quoteRecords.id, quoteId))

  const [quoteRow] = await tx
    .select({ rfqId: quoteRecords.rfqId })
    .from(quoteRecords)
    .where(eq(quoteRecords.id, quoteId))
    .limit(1)
  if (quoteRow) {
    await tx
      .update(rfqs)
      .set({
        subject: save.subject ?? null,
        customerCompanyId: save.customerCompanyId ?? null,
        customerNameSnapshot: save.customerNameSnapshot ?? null,
        customerEmailSnapshot: save.customerEmailSnapshot ?? null,
        updatedAt: new Date(),
      })
      .where(eq(rfqs.id, quoteRow.rfqId))
  }

  await replaceQuoteContent(tx, quoteId, save.lanes, save.chargeLines)
}
