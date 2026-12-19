import type { Db } from "@workspace/db"
import {
  chargeLines,
  quoteRecords,
  rfqs,
  type QuoteRecordRow,
  type RfqRow,
} from "@workspace/db/schema/quotes"
import { and, eq } from "drizzle-orm"

import {
  readLaneCargos,
  readLaneLegs,
  readQuoteLanes,
} from "./quote-details-read"
import {
  mapCargo,
  mapChargeLine,
  mapLane,
  mapLeg,
  mapQuoteHeader,
  mapRfq,
} from "./quote-map"
import type { TxLike } from "./quote-tx"
import type { ChargeLineRecord, LegRecord, QuoteDetail } from "./quote.types"

export async function assembleDetailForTx(
  tx: TxLike,
  orgId: string,
  quoteId: string
): Promise<QuoteDetail | null> {
  const [quoteRow] = await tx
    .select()
    .from(quoteRecords)
    .where(and(eq(quoteRecords.id, quoteId), eq(quoteRecords.orgId, orgId)))
    .limit(1)
  if (!quoteRow) return null
  const [rfqRow] = await tx
    .select()
    .from(rfqs)
    .where(eq(rfqs.id, quoteRow.rfqId))
    .limit(1)
  if (!rfqRow) return null
  return assembleDetailTx(tx, quoteRow, rfqRow)
}

export async function assembleDetailTx(
  db: Pick<Db, "select">,
  quoteRow: QuoteRecordRow,
  rfqRow: RfqRow
): Promise<QuoteDetail> {
  const chargeRows = await db
    .select()
    .from(chargeLines)
    .where(eq(chargeLines.quoteId, quoteRow.id))

  const chargesByLeg = new Map<string, ChargeLineRecord[]>()
  const quoteLevelCharges: ChargeLineRecord[] = []
  for (const row of chargeRows) {
    const mapped = mapChargeLine(row)
    if (!mapped.legId) {
      quoteLevelCharges.push(mapped)
      continue
    }
    const list = chargesByLeg.get(mapped.legId) ?? []
    list.push(mapped)
    chargesByLeg.set(mapped.legId, list)
  }

  const lanes = readQuoteLanes(quoteRow.details)
    .map((lane) => {
      const mapped = mapLane(quoteRow.id, lane)
      const legs: Array<LegRecord & { chargeLines: ChargeLineRecord[] }> =
        readLaneLegs(lane)
          .map((leg) => {
            const mappedLeg = mapLeg(mapped.id, leg)
            return {
              ...mappedLeg,
              chargeLines: (chargesByLeg.get(mappedLeg.id) ?? []).sort(
                (a, b) => a.sortOrder - b.sortOrder
              ),
            }
          })
          .sort((a, b) => a.sortOrder - b.sortOrder)
      return {
        ...mapped,
        cargos: readLaneCargos(lane).map((cargo) => mapCargo(mapped.id, cargo)),
        legs,
      }
    })
    .sort((a, b) => a.sortOrder - b.sortOrder)

  return {
    quote: mapQuoteHeader(quoteRow),
    rfq: mapRfq(rfqRow),
    lanes,
    chargeLines: quoteLevelCharges.sort((a, b) => a.sortOrder - b.sortOrder),
  }
}
