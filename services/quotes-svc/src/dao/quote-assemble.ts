import type { Db } from "@workspace/db"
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
  type QuoteRecordRow,
  type RfqRow,
} from "@workspace/db/schema/quotes"
import { and, eq, inArray } from "drizzle-orm"

import {
  mapAir,
  mapCargo,
  mapCartage,
  mapChargeLine,
  mapFcl,
  mapLane,
  mapLegBase,
  mapQuoteHeader,
  mapRfq,
} from "./quote-map"
import type { TxLike } from "./quote-tx"
import type {
  CargoRecord,
  ChargeLineRecord,
  LegRecord,
  QuoteDetail,
} from "./quote.types"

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
  const laneRows = await db
    .select()
    .from(lanes)
    .where(eq(lanes.quoteId, quoteRow.id))

  const laneIds = laneRows.map((l) => l.id)
  const legRows =
    laneIds.length === 0
      ? []
      : await db.select().from(legs).where(inArray(legs.laneId, laneIds))

  const cargoRows =
    laneIds.length === 0
      ? []
      : await db.select().from(cargos).where(inArray(cargos.laneId, laneIds))

  const legIds = legRows.map((l) => l.id)
  const fclRows =
    legIds.length === 0
      ? []
      : await db.select().from(legFcl).where(inArray(legFcl.legId, legIds))
  const airRows =
    legIds.length === 0
      ? []
      : await db.select().from(legAir).where(inArray(legAir.legId, legIds))
  const cartageRows =
    legIds.length === 0
      ? []
      : await db
          .select()
          .from(legCartage)
          .where(inArray(legCartage.legId, legIds))

  const chargeRows = await db
    .select()
    .from(chargeLines)
    .where(eq(chargeLines.quoteId, quoteRow.id))

  const fclByLeg = new Map(fclRows.map((r) => [r.legId, mapFcl(r)]))
  const airByLeg = new Map(airRows.map((r) => [r.legId, mapAir(r)]))
  const cartageByLeg = new Map(
    cartageRows.map((r) => [r.legId, mapCartage(r)])
  )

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

  const cargosByLane = new Map<string, CargoRecord[]>()
  for (const row of cargoRows) {
    const mapped = mapCargo(row)
    const list = cargosByLane.get(mapped.laneId) ?? []
    list.push(mapped)
    cargosByLane.set(mapped.laneId, list)
  }

  const legsByLane = new Map<
    string,
    Array<LegRecord & { chargeLines: ChargeLineRecord[] }>
  >()
  for (const row of legRows) {
    const mapped = mapLegBase(row)
    const list = legsByLane.get(mapped.laneId) ?? []
    list.push({
      ...mapped,
      fcl: fclByLeg.get(mapped.id) ?? null,
      air: airByLeg.get(mapped.id) ?? null,
      cartage: cartageByLeg.get(mapped.id) ?? null,
      chargeLines: (chargesByLeg.get(mapped.id) ?? []).sort(
        (a, b) => a.sortOrder - b.sortOrder
      ),
    })
    legsByLane.set(mapped.laneId, list)
  }

  return {
    quote: mapQuoteHeader(quoteRow),
    rfq: mapRfq(rfqRow),
    lanes: laneRows
      .map((row) => {
        const mapped = mapLane(row)
        return {
          ...mapped,
          cargos: cargosByLane.get(mapped.id) ?? [],
          legs: (legsByLane.get(mapped.id) ?? []).sort(
            (a, b) => a.sortOrder - b.sortOrder
          ),
        }
      })
      .sort((a, b) => a.sortOrder - b.sortOrder),
    chargeLines: quoteLevelCharges.sort((a, b) => a.sortOrder - b.sortOrder),
  }
}
