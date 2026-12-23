import { chargeLines, quoteRecords, rfqs } from "@workspace/db/schema/quotes"
import { eq } from "drizzle-orm"

import { readQuoteDetails } from "./quote-details-read"
import {
  chargeLineDetailsFromWrite,
  quoteDocumentFromWrite,
} from "./quote-details-write"
import { fxColumns } from "./quote-fx-columns"
import { snapshotToSaveDraft } from "./quote-history"
import { parseOptionalDate, type TxLike } from "./quote-tx"
import type { ChargeLineWrite, LaneWrite, QuoteDetail } from "./quote.types"

type ChargeInsert = ChargeLineWrite & { quoteId: string; legId: string | null }

async function insertChargeLine(tx: TxLike, line: ChargeInsert) {
  await tx.insert(chargeLines).values({
    quoteId: line.quoteId,
    sortOrder: line.sortOrder,
    code: line.code ?? null,
    name: line.name,
    kind: line.kind ?? "surcharge",
    currency: line.currency,
    buyAmount: line.buyAmount ?? null,
    sellAmount: line.sellAmount ?? null,
    includedInTotal: line.includedInTotal ?? true,
    marginMode: line.marginMode ?? null,
    marginValue: line.marginValue ?? null,
    marginSource: line.marginSource ?? null,
    pricingTierId: line.pricingTierId ?? null,
    sourceChargeId: line.sourceChargeId ?? null,
    details: chargeLineDetailsFromWrite(line),
  })
}

async function writeDocument(
  tx: TxLike,
  quoteId: string,
  lanes: Array<LaneWrite | QuoteDetail["lanes"][number]>,
  quoteChargeLines: ChargeLineWrite[],
  header?: { incoterm?: string | null; commodity?: string | null }
) {
  const [quoteRow] = await tx
    .select({ details: quoteRecords.details })
    .from(quoteRecords)
    .where(eq(quoteRecords.id, quoteId))
    .limit(1)
  const current = quoteRow ? readQuoteDetails(quoteRow.details) : null
  const document = quoteDocumentFromWrite({
    incoterm: header?.incoterm ?? current?.incoterm ?? null,
    commodity: header?.commodity ?? current?.commodity ?? null,
    lanes,
  })

  await tx
    .update(quoteRecords)
    .set({ details: document.details, updatedAt: new Date() })
    .where(eq(quoteRecords.id, quoteId))

  await tx.delete(chargeLines).where(eq(chargeLines.quoteId, quoteId))

  for (const [laneIndex, lane] of lanes.entries()) {
    const legIds = document.legIdsByLane[laneIndex] ?? []
    for (const [legIndex, leg] of lane.legs.entries()) {
      const legId = legIds[legIndex]
      if (!legId) continue
      for (const line of leg.chargeLines) {
        await insertChargeLine(tx, { ...line, quoteId, legId })
      }
    }
  }

  for (const line of quoteChargeLines) {
    await insertChargeLine(tx, { ...line, quoteId, legId: null })
  }
}

export async function replaceQuoteContent(
  tx: TxLike,
  quoteId: string,
  laneWrites: LaneWrite[],
  quoteChargeLines: ChargeLineWrite[],
  header?: { incoterm?: string | null; commodity?: string | null }
) {
  await writeDocument(tx, quoteId, laneWrites, quoteChargeLines, header)
}

export async function copyQuoteTree(
  tx: TxLike,
  quoteId: string,
  source: QuoteDetail
) {
  const lanes = source.lanes.map((lane) => ({
    ...lane,
    id: undefined,
    cargos: lane.cargos.map((cargo) => ({ ...cargo, id: undefined })),
    legs: lane.legs.map((leg) => ({ ...leg, id: undefined })),
  }))
  await writeDocument(tx, quoteId, lanes, source.chargeLines, {
    incoterm: source.quote.incoterm,
    commodity: source.quote.commodity,
  })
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
      validFrom: parseOptionalDate(save.validFrom),
      validTo: parseOptionalDate(save.validTo),
      customerCompanyId: save.customerCompanyId ?? null,
      customerNameSnapshot: save.customerNameSnapshot ?? null,
      customerEmailSnapshot: save.customerEmailSnapshot ?? null,
      customerCompanyType: save.customerCompanyType ?? null,
      labels: save.labels ?? [],
      totalSellAmount: snapshot.quote.totalSellAmount,
      ...fxColumns(snapshot.quote.fxRates),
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

  await replaceQuoteContent(tx, quoteId, save.lanes, save.chargeLines, {
    incoterm: save.incoterm ?? null,
    commodity: save.commodity ?? null,
  })
}
