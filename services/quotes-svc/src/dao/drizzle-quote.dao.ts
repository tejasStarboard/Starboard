import type { Db } from "@workspace/db"
import { members, user } from "@workspace/db/auth-schema"
import type { JsonObject } from "@workspace/module-kit"
import {
  bookingRequestLines,
  bookingRequests,
  cargos,
  chargeLines,
  lanes,
  legAir,
  legCartage,
  legFcl,
  legs,
  orgCounters,
  quoteEvents,
  quoteRecords,
  quoteSends,
  rfqs,
} from "@workspace/db/schema/quotes"
import {
  applyTierToBuy,
  defaultQuoteValidityPeriod,
  formatDocumentNumber,
  generateQuoteShortId,
  parseNumeric,
  isQuoteStatus,
  quoteStatusCapabilities,
  sumChargeLines,
  toNumericString,
  type ChargeLineInput,
  type PricingTierConstraints,
} from "@workspace/quotes"
import {
  and,
  asc,
  count,
  desc,
  eq,
  exists,
  gte,
  ilike,
  inArray,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm"

import type {
  ApplyPricingTierInput,
  BookingRequestRecord,
  CargoRecord,
  ChargeLineRecord,
  CreateBookingRequestInput,
  CreateDraftInput,
  LaneRecord,
  LegAirRecord,
  LegCartageRecord,
  LegFclRecord,
  LegRecord,
  QuoteDao,
  QuoteDetail,
  QuoteEventRecord,
  QuoteHeader,
  QuoteListFilters,
  QuoteListResult,
  QuoteOwnerOption,
  ReviseQuoteInput,
  RfqRecord,
  SaveDraftInput,
  SendQuoteInput,
  SetOutcomeInput,
  SetOwnerInput,
  SetStatusInput,
} from "./quote.dao"

type TxLike = {
  insert: Db["insert"]
  select: Db["select"]
  update: Db["update"]
  delete: Db["delete"]
}

function isUniqueViolation(err: unknown): boolean {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "23505"
  )
}

async function allocateShortId(tx: TxLike, orgId: string): Promise<string> {
  for (let attempt = 0; attempt < 16; attempt++) {
    const shortId = generateQuoteShortId()
    const [existing] = await tx
      .select({ id: quoteRecords.id })
      .from(quoteRecords)
      .where(
        and(eq(quoteRecords.orgId, orgId), eq(quoteRecords.shortId, shortId))
      )
      .limit(1)
    if (!existing) return shortId
  }
  throw new Error("failed to allocate quote short_id")
}

function mapQuoteHeader(row: typeof quoteRecords.$inferSelect): QuoteHeader {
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

function mapRfq(row: typeof rfqs.$inferSelect): RfqRecord {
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

function mapLane(row: typeof lanes.$inferSelect): LaneRecord {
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

function mapLegBase(
  row: typeof legs.$inferSelect
): Omit<LegRecord, "fcl" | "air" | "cartage"> {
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
  }
}

function mapCargo(row: typeof cargos.$inferSelect): CargoRecord {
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

function mapChargeLine(row: typeof chargeLines.$inferSelect): ChargeLineRecord {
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

function mapFcl(row: typeof legFcl.$inferSelect): LegFclRecord {
  return {
    containerType: row.containerType,
    containerQty: row.containerQty,
    freeDays: row.freeDays,
    demurrageNotes: row.demurrageNotes,
  }
}

function mapAir(row: typeof legAir.$inferSelect): LegAirRecord {
  return {
    airlineCode: row.airlineCode,
    flightNumber: row.flightNumber,
    chargeableWeightKg: row.chargeableWeightKg,
    volumeWeightKg: row.volumeWeightKg,
    uldType: row.uldType,
  }
}

function mapCartage(row: typeof legCartage.$inferSelect): LegCartageRecord {
  return {
    vehicleType: row.vehicleType,
    waitingHours: row.waitingHours,
    distanceKm: row.distanceKm,
    pickupWindow: row.pickupWindow,
  }
}

async function appendEvent(
  tx: TxLike,
  input: {
    orgId: string
    quoteId: string
    type: string
    actorUserId?: string | null
    payload?: JsonObject | null
  }
) {
  await tx.insert(quoteEvents).values({
    orgId: input.orgId,
    quoteId: input.quoteId,
    type: input.type,
    actorUserId: input.actorUserId ?? null,
    payload: input.payload ?? null,
  })
}

export class DrizzleQuoteDao implements QuoteDao {
  constructor(private readonly db: Db) {}

  async listByOrg(
    orgId: string,
    filters: QuoteListFilters = {}
  ): Promise<QuoteListResult> {
    const limit = Math.min(Math.max(filters.limit ?? 20, 1), 100)
    const offset = Math.max(filters.offset ?? 0, 0)
    const conditions = this.buildListConditions(orgId, filters)

    const [totalRow] = await this.db
      .select({ value: count() })
      .from(quoteRecords)
      .innerJoin(rfqs, eq(quoteRecords.rfqId, rfqs.id))
      .where(and(...conditions))

    const total = totalRow?.value ?? 0

    const rows = await this.db
      .select({
        id: quoteRecords.id,
        orgId: quoteRecords.orgId,
        rfqId: quoteRecords.rfqId,
        quoteNumber: quoteRecords.quoteNumber,
        shortId: quoteRecords.shortId,
        status: quoteRecords.status,
        version: quoteRecords.version,
        displayCurrency: quoteRecords.displayCurrency,
        customerNameSnapshot: quoteRecords.customerNameSnapshot,
        customerCompanyType: quoteRecords.customerCompanyType,
        labels: quoteRecords.labels,
        ownerUserId: quoteRecords.ownerUserId,
        ownerName: user.name,
        source: rfqs.source,
        validTo: quoteRecords.validTo,
        totalSellAmount: quoteRecords.totalSellAmount,
        totalBuyAmount: quoteRecords.totalBuyAmount,
        createdAt: quoteRecords.createdAt,
        updatedAt: quoteRecords.updatedAt,
        rfqNumber: rfqs.rfqNumber,
        subject: rfqs.subject,
      })
      .from(quoteRecords)
      .innerJoin(rfqs, eq(quoteRecords.rfqId, rfqs.id))
      .leftJoin(user, eq(quoteRecords.ownerUserId, user.id))
      .where(and(...conditions))
      .orderBy(desc(quoteRecords.updatedAt))
      .limit(limit)
      .offset(offset)

    const statusCounts = await this.countByStatus(orgId, filters)

    if (rows.length === 0) {
      return { items: [], total, limit, offset, statusCounts }
    }

    const quoteIds = rows.map((row) => row.id)
    const firstLanes = await this.db
      .select({
        quoteId: lanes.quoteId,
        sortOrder: lanes.sortOrder,
        primaryServiceType: lanes.primaryServiceType,
        originName: lanes.originName,
        originCode: lanes.originCode,
        destinationName: lanes.destinationName,
        destinationCode: lanes.destinationCode,
      })
      .from(lanes)
      .where(inArray(lanes.quoteId, quoteIds))
      .orderBy(lanes.sortOrder)

    const laneByQuote = new Map<string, (typeof firstLanes)[number]>()
    for (const lane of firstLanes) {
      if (!laneByQuote.has(lane.quoteId)) {
        laneByQuote.set(lane.quoteId, lane)
      }
    }

    return {
      items: rows.map((row) => {
        const lane = laneByQuote.get(row.id)
        return {
          ...row,
          labels: row.labels ?? [],
          ownerName: row.ownerName?.trim() || null,
          primaryServiceType: lane?.primaryServiceType ?? null,
          originName: lane?.originName ?? null,
          originCode: lane?.originCode ?? null,
          destinationName: lane?.destinationName ?? null,
          destinationCode: lane?.destinationCode ?? null,
        }
      }),
      total,
      limit,
      offset,
      statusCounts,
    }
  }

  private async countByStatus(
    orgId: string,
    filters: QuoteListFilters
  ): Promise<Record<string, number>> {
    const conditions = this.buildListConditions(orgId, {
      ...filters,
      status: undefined,
      limit: undefined,
      offset: undefined,
    })
    const rows = await this.db
      .select({
        status: quoteRecords.status,
        value: count(),
      })
      .from(quoteRecords)
      .innerJoin(rfqs, eq(quoteRecords.rfqId, rfqs.id))
      .where(and(...conditions))
      .groupBy(quoteRecords.status)

    const counts: Record<string, number> = {}
    for (const row of rows) {
      counts[row.status] = row.value
    }
    return counts
  }

  private buildListConditions(orgId: string, filters: QuoteListFilters): SQL[] {
    const conditions: SQL[] = [eq(quoteRecords.orgId, orgId)]

    const quoteQuery = filters.quoteQuery?.trim()
    if (quoteQuery) {
      const pattern = `%${quoteQuery}%`
      conditions.push(
        or(
          ilike(quoteRecords.quoteNumber, pattern),
          ilike(quoteRecords.shortId, pattern)
        )!
      )
    }

    const customer = filters.customer?.trim()
    if (customer) {
      conditions.push(ilike(quoteRecords.customerNameSnapshot, `%${customer}%`))
    }

    if (filters.ownerUserId?.trim()) {
      conditions.push(eq(quoteRecords.ownerUserId, filters.ownerUserId.trim()))
    }

    const statuses = (filters.status ?? [])
      .map((value) => value.trim())
      .filter(Boolean)
    if (statuses.length > 0) {
      conditions.push(inArray(quoteRecords.status, statuses))
    }

    const companyTypes = (filters.companyType ?? [])
      .map((value) => value.trim())
      .filter(Boolean)
    if (companyTypes.length > 0) {
      conditions.push(inArray(quoteRecords.customerCompanyType, companyTypes))
    }

    if (filters.createdFrom) {
      conditions.push(gte(quoteRecords.createdAt, filters.createdFrom))
    }
    if (filters.createdTo) {
      const end = new Date(filters.createdTo)
      end.setUTCHours(23, 59, 59, 999)
      conditions.push(lte(quoteRecords.createdAt, end))
    }

    if (filters.expiringFrom) {
      conditions.push(gte(quoteRecords.validTo, filters.expiringFrom))
    }
    if (filters.expiringTo) {
      const end = new Date(filters.expiringTo)
      end.setUTCHours(23, 59, 59, 999)
      conditions.push(lte(quoteRecords.validTo, end))
    }

    const modes = (filters.mode ?? [])
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean)
    const origin = filters.origin?.trim()
    const destination = filters.destination?.trim()
    const pol = filters.pol?.trim()
    const pod = filters.pod?.trim()

    if (modes.length > 0 || origin || destination || pol || pod) {
      const laneConditions: SQL[] = [eq(lanes.quoteId, quoteRecords.id)]
      if (modes.length > 0) {
        // Exact service_type match (fcl, origin_cartage, destination_drayage, …).
        laneConditions.push(
          or(
            inArray(lanes.primaryServiceType, modes),
            exists(
              this.db
                .select({ id: legs.id })
                .from(legs)
                .where(
                  and(
                    eq(legs.laneId, lanes.id),
                    inArray(legs.serviceType, modes)
                  )
                )
            )
          )!
        )
      }
      if (origin) {
        laneConditions.push(
          or(
            ilike(lanes.originName, `%${origin}%`),
            ilike(lanes.originCode, `%${origin}%`)
          )!
        )
      }
      if (destination) {
        laneConditions.push(
          or(
            ilike(lanes.destinationName, `%${destination}%`),
            ilike(lanes.destinationCode, `%${destination}%`)
          )!
        )
      }
      if (pol) {
        laneConditions.push(ilike(lanes.originCode, `%${pol}%`))
      }
      if (pod) {
        laneConditions.push(ilike(lanes.destinationCode, `%${pod}%`))
      }
      conditions.push(
        exists(
          this.db
            .select({ id: lanes.id })
            .from(lanes)
            .where(and(...laneConditions))
        )
      )
    }

    return conditions
  }

  async listOwners(orgId: string): Promise<QuoteOwnerOption[]> {
    const rows = await this.db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
      })
      .from(members)
      .innerJoin(user, eq(user.id, members.userId))
      .where(eq(members.organizationId, orgId))
      .orderBy(asc(user.name), asc(user.id))

    return rows.map((row) => ({
      id: row.id,
      name: row.name.trim() || row.id,
      email: row.email.trim(),
    }))
  }

  async getDetail(orgId: string, quoteId: string): Promise<QuoteDetail | null> {
    const [quoteRow] = await this.db
      .select()
      .from(quoteRecords)
      .where(and(eq(quoteRecords.id, quoteId), eq(quoteRecords.orgId, orgId)))
      .limit(1)
    if (!quoteRow) return null

    const [rfqRow] = await this.db
      .select()
      .from(rfqs)
      .where(eq(rfqs.id, quoteRow.rfqId))
      .limit(1)
    if (!rfqRow) return null

    return this.assembleDetailTx(this.db, quoteRow, rfqRow)
  }

  async createDraft(input: CreateDraftInput): Promise<QuoteDetail> {
    return this.db.transaction(async (tx) => {
      const [counters] = await tx
        .insert(orgCounters)
        .values({
          orgId: input.orgId,
          nextRfqSeq: 2,
          nextQuoteSeq: 2,
        })
        .onConflictDoUpdate({
          target: orgCounters.orgId,
          set: {
            nextRfqSeq: sql`${orgCounters.nextRfqSeq} + 1`,
            nextQuoteSeq: sql`${orgCounters.nextQuoteSeq} + 1`,
            updatedAt: new Date(),
          },
        })
        .returning({
          nextRfqSeq: orgCounters.nextRfqSeq,
          nextQuoteSeq: orgCounters.nextQuoteSeq,
        })

      const rfqSeq = (counters?.nextRfqSeq ?? 2) - 1
      const quoteSeq = (counters?.nextQuoteSeq ?? 2) - 1
      const rfqNumber = formatDocumentNumber("RFQ", rfqSeq)
      const quoteNumber = formatDocumentNumber("Q", quoteSeq)
      const shortId = await allocateShortId(tx, input.orgId)

      const [rfqRow] = await tx
        .insert(rfqs)
        .values({
          orgId: input.orgId,
          rfqNumber,
          source: input.source ?? "manual",
          subject: input.subject ?? null,
          customerCompanyId: input.customerCompanyId ?? null,
          customerNameSnapshot: input.customerNameSnapshot ?? null,
          customerEmailSnapshot: input.customerEmailSnapshot ?? null,
          createdByUserId: input.userId,
        })
        .returning()

      if (!rfqRow) throw new Error("failed to create rfq")

      const { validFrom, validTo } = defaultQuoteValidityPeriod()

      let quoteRow: typeof quoteRecords.$inferSelect | undefined
      try {
        ;[quoteRow] = await tx
          .insert(quoteRecords)
          .values({
            orgId: input.orgId,
            rfqId: rfqRow.id,
            quoteNumber,
            shortId,
            status: "draft",
            version: 1,
            displayCurrency: input.displayCurrency ?? "USD",
            incoterm: input.incoterm ?? null,
            customerCompanyId: input.customerCompanyId ?? null,
            customerNameSnapshot: input.customerNameSnapshot ?? null,
            customerEmailSnapshot: input.customerEmailSnapshot ?? null,
            ownerUserId: input.userId,
            validFrom,
            validTo,
            totalSellAmount: "0.0000",
            totalBuyAmount: "0.0000",
            totalsAsOfVersion: 1,
          })
          .returning()
      } catch (err) {
        if (isUniqueViolation(err)) {
          throw new Error("failed to create quote: short_id collision")
        }
        throw err
      }

      if (!quoteRow) throw new Error("failed to create quote")

      await tx
        .update(rfqs)
        .set({
          currentQuoteId: quoteRow.id,
          updatedAt: new Date(),
        })
        .where(eq(rfqs.id, rfqRow.id))

      const [laneRow] = await tx
        .insert(lanes)
        .values({
          quoteId: quoteRow.id,
          sortOrder: 0,
        })
        .returning()

      if (!laneRow) throw new Error("failed to create lane")

      await tx.insert(legs).values({
        laneId: laneRow.id,
        sortOrder: 0,
        inScope: true,
      })

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: quoteRow.id,
        type: "created",
        actorUserId: input.userId,
        payload: { quoteNumber, rfqNumber },
      })

      return this.assembleDetailTx(tx, quoteRow, {
        ...rfqRow,
        currentQuoteId: quoteRow.id,
      })
    })
  }

  async saveDraft(input: SaveDraftInput): Promise<QuoteDetail> {
    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(quoteRecords)
        .where(
          and(
            eq(quoteRecords.id, input.quoteId),
            eq(quoteRecords.orgId, input.orgId)
          )
        )
        .limit(1)

      if (!existing) {
        throw new QuoteNotFoundError()
      }
      if (!quoteStatusCapabilities(existing.status).editable) {
        throw new QuoteNotEditableError(existing.status)
      }

      const nextVersion = existing.version + 1

      const parseOptionalDate = (
        value: Date | string | null | undefined,
        fallback: Date | null
      ): Date | null => {
        if (value === undefined) return fallback
        if (value == null || value === "") return null
        if (value instanceof Date) return value
        const parsed = new Date(value)
        return Number.isNaN(parsed.getTime()) ? null : parsed
      }

      await tx
        .update(quoteRecords)
        .set({
          version: nextVersion,
          displayCurrency: input.displayCurrency ?? existing.displayCurrency,
          incoterm: input.incoterm ?? null,
          commodity: input.commodity ?? null,
          validFrom: parseOptionalDate(input.validFrom, existing.validFrom),
          validTo: parseOptionalDate(input.validTo, existing.validTo),
          customerCompanyId: input.customerCompanyId ?? null,
          customerNameSnapshot: input.customerNameSnapshot ?? null,
          customerEmailSnapshot: input.customerEmailSnapshot ?? null,
          customerCompanyType: input.customerCompanyType ?? null,
          labels: input.labels ?? [],
          totalSellAmount: input.totalSellAmount,
          totalBuyAmount: input.totalBuyAmount,
          totalsAsOfVersion: nextVersion,
          updatedAt: new Date(),
        })
        .where(eq(quoteRecords.id, input.quoteId))

      if (input.subject !== undefined) {
        await tx
          .update(rfqs)
          .set({
            subject: input.subject,
            customerCompanyId: input.customerCompanyId ?? null,
            customerNameSnapshot: input.customerNameSnapshot ?? null,
            customerEmailSnapshot: input.customerEmailSnapshot ?? null,
            updatedAt: new Date(),
          })
          .where(eq(rfqs.id, existing.rfqId))
      }

      await tx.delete(chargeLines).where(eq(chargeLines.quoteId, input.quoteId))
      await tx.delete(lanes).where(eq(lanes.quoteId, input.quoteId))

      for (const lane of input.lanes) {
        const [laneRow] = await tx
          .insert(lanes)
          .values({
            quoteId: input.quoteId,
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
            await tx.insert(chargeLines).values({
              quoteId: input.quoteId,
              legId: legRow.id,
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
        }
      }

      for (const line of input.chargeLines) {
        await tx.insert(chargeLines).values({
          quoteId: input.quoteId,
          legId: null,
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

      const [quoteRow] = await tx
        .select()
        .from(quoteRecords)
        .where(eq(quoteRecords.id, input.quoteId))
        .limit(1)
      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)

      if (!quoteRow || !rfqRow) throw new Error("quote missing after save")

      return this.assembleDetailTx(tx, quoteRow, rfqRow)
    })
  }

  async send(input: SendQuoteInput): Promise<QuoteDetail> {
    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(quoteRecords)
        .where(
          and(
            eq(quoteRecords.id, input.quoteId),
            eq(quoteRecords.orgId, input.orgId)
          )
        )
        .limit(1)

      if (!existing) throw new QuoteNotFoundError()
      if (!quoteStatusCapabilities(existing.status).sendable) {
        throw new QuoteInvalidTransitionError(existing.status, "sent")
      }

      const now = new Date()
      const [sendRow] = await tx
        .insert(quoteSends)
        .values({
          quoteId: existing.id,
          quoteVersion: existing.version,
          sentAt: now,
          actorUserId: input.actorUserId,
          displayCurrency: existing.displayCurrency,
          totalSellAmount: existing.totalSellAmount,
          totalBuyAmount: existing.totalBuyAmount,
        })
        .returning()

      const [quoteRow] = await tx
        .update(quoteRecords)
        .set({
          status: "sent",
          sentAt: now,
          updatedAt: now,
        })
        .where(eq(quoteRecords.id, existing.id))
        .returning()

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "sent",
        actorUserId: input.actorUserId,
        payload: {
          quoteSendId: sendRow?.id ?? null,
          version: existing.version,
        },
      })

      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)

      if (!quoteRow || !rfqRow) throw new Error("quote missing after send")
      return this.assembleDetailTx(tx, quoteRow, rfqRow)
    })
  }

  async applyPricingTier(input: ApplyPricingTierInput): Promise<QuoteDetail> {
    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(quoteRecords)
        .where(
          and(
            eq(quoteRecords.id, input.quoteId),
            eq(quoteRecords.orgId, input.orgId)
          )
        )
        .limit(1)

      if (!existing) throw new QuoteNotFoundError()
      if (!quoteStatusCapabilities(existing.status).editable) {
        throw new QuoteNotEditableError(existing.status)
      }

      const tier: PricingTierConstraints | null = input.pricingTierId
        ? {
            marginMode: input.marginMode,
            marginValue: parseNumeric(input.marginValue),
            minMarginPct:
              input.minMarginPct == null
                ? null
                : parseNumeric(input.minMarginPct),
            maxMarginPct:
              input.maxMarginPct == null
                ? null
                : parseNumeric(input.maxMarginPct),
          }
        : null

      const lines = await tx
        .select()
        .from(chargeLines)
        .where(eq(chargeLines.quoteId, input.quoteId))

      const rollupInputs: ChargeLineInput[] = []

      for (const line of lines) {
        const buy = parseNumeric(line.buyAmount)
        if (!line.includedInTotal || buy <= 0) {
          rollupInputs.push({
            currency: line.currency,
            buyAmount: buy,
            sellAmount: parseNumeric(line.sellAmount),
            quantity: parseNumeric(line.quantity),
            calcMethod: line.calcMethod,
            includedInTotal: line.includedInTotal,
          })
          continue
        }

        const applied = applyTierToBuy(buy, tier)
        await tx
          .update(chargeLines)
          .set({
            sellAmount: toNumericString(applied.sell),
            marginMode: applied.dial.mode,
            marginValue: toNumericString(applied.dial.value),
            marginSource: applied.marginSource,
            pricingTierId: input.pricingTierId,
          })
          .where(eq(chargeLines.id, line.id))

        rollupInputs.push({
          currency: line.currency,
          buyAmount: buy,
          sellAmount: applied.sell,
          quantity: parseNumeric(line.quantity),
          calcMethod: line.calcMethod,
          includedInTotal: line.includedInTotal,
        })
      }

      const totals = sumChargeLines(rollupInputs)
      const nextVersion = existing.version + 1

      const [quoteRow] = await tx
        .update(quoteRecords)
        .set({
          version: nextVersion,
          pricingTierId: input.pricingTierId,
          pricingTierNameSnapshot: input.pricingTierName,
          totalSellAmount: toNumericString(totals.sell),
          totalBuyAmount: toNumericString(totals.buy),
          totalsAsOfVersion: nextVersion,
          updatedAt: new Date(),
        })
        .where(eq(quoteRecords.id, existing.id))
        .returning()

      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "pricing_applied",
        actorUserId: input.actorUserId ?? null,
        payload: {
          pricingTierId: input.pricingTierId,
          pricingTierName: input.pricingTierName,
        },
      })

      if (!quoteRow || !rfqRow) throw new Error("quote missing after pricing")
      return this.assembleDetailTx(tx, quoteRow, rfqRow)
    })
  }

  async setOutcome(input: SetOutcomeInput): Promise<QuoteDetail> {
    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(quoteRecords)
        .where(
          and(
            eq(quoteRecords.id, input.quoteId),
            eq(quoteRecords.orgId, input.orgId)
          )
        )
        .limit(1)

      if (!existing) throw new QuoteNotFoundError()

      if (!quoteStatusCapabilities(existing.status).canSetOutcome) {
        throw new QuoteInvalidTransitionError(existing.status, input.status)
      }

      const now = new Date()
      const patch: Partial<typeof quoteRecords.$inferInsert> = {
        status: input.status,
        outcomeReason: input.reason ?? null,
        updatedAt: now,
        wonAt: null,
        lostAt: null,
        expiredAt: null,
      }
      if (input.status === "won") patch.wonAt = now
      if (input.status === "loss") patch.lostAt = now
      if (input.status === "expired") patch.expiredAt = now

      const [quoteRow] = await tx
        .update(quoteRecords)
        .set(patch)
        .where(eq(quoteRecords.id, existing.id))
        .returning()

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "outcome",
        payload: {
          status: input.status,
          reason: input.reason ?? null,
        },
      })

      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)

      if (!quoteRow || !rfqRow) throw new Error("quote missing after outcome")
      return this.assembleDetailTx(tx, quoteRow, rfqRow)
    })
  }

  async setStatus(input: SetStatusInput): Promise<QuoteDetail> {
    if (!isQuoteStatus(input.status)) {
      throw new QuoteInvalidTransitionError("unknown", input.status)
    }

    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(quoteRecords)
        .where(
          and(
            eq(quoteRecords.id, input.quoteId),
            eq(quoteRecords.orgId, input.orgId)
          )
        )
        .limit(1)

      if (!existing) throw new QuoteNotFoundError()

      if (existing.status === input.status) {
        const [rfqRow] = await tx
          .select()
          .from(rfqs)
          .where(eq(rfqs.id, existing.rfqId))
          .limit(1)
        if (!rfqRow) throw new Error("rfq missing")
        return this.assembleDetailTx(tx, existing, rfqRow)
      }

      const now = new Date()
      const patch: Partial<typeof quoteRecords.$inferInsert> = {
        status: input.status,
        updatedAt: now,
        wonAt: null,
        lostAt: null,
        expiredAt: null,
      }
      if (input.status === "won") patch.wonAt = now
      if (input.status === "loss") patch.lostAt = now
      if (input.status === "expired") patch.expiredAt = now
      if (input.status === "sent" && !existing.sentAt) patch.sentAt = now
      if (quoteStatusCapabilities(input.status).outcome) {
        patch.outcomeReason = null
      }

      const [quoteRow] = await tx
        .update(quoteRecords)
        .set(patch)
        .where(eq(quoteRecords.id, existing.id))
        .returning()

      const eventType = quoteStatusCapabilities(input.status).outcome
        ? "outcome"
        : input.status === "sent"
          ? "sent"
          : "saved"

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: eventType,
        actorUserId: input.actorUserId ?? null,
        payload: {
          status: input.status,
          previousStatus: existing.status,
        },
      })

      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)

      if (!quoteRow || !rfqRow) throw new Error("quote missing after status")
      return this.assembleDetailTx(tx, quoteRow, rfqRow)
    })
  }

  async setOwner(input: SetOwnerInput): Promise<QuoteDetail> {
    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(quoteRecords)
        .where(
          and(
            eq(quoteRecords.id, input.quoteId),
            eq(quoteRecords.orgId, input.orgId)
          )
        )
        .limit(1)

      if (!existing) throw new QuoteNotFoundError()

      if (input.ownerUserId) {
        const [member] = await tx
          .select({ userId: members.userId })
          .from(members)
          .where(
            and(
              eq(members.organizationId, input.orgId),
              eq(members.userId, input.ownerUserId)
            )
          )
          .limit(1)
        if (!member) {
          throw new QuoteInvalidTransitionError(
            existing.ownerUserId ?? "none",
            input.ownerUserId
          )
        }
      }

      if ((existing.ownerUserId ?? null) === (input.ownerUserId ?? null)) {
        const [rfqRow] = await tx
          .select()
          .from(rfqs)
          .where(eq(rfqs.id, existing.rfqId))
          .limit(1)
        if (!rfqRow) throw new Error("rfq missing")
        return this.assembleDetailTx(tx, existing, rfqRow)
      }

      const [quoteRow] = await tx
        .update(quoteRecords)
        .set({
          ownerUserId: input.ownerUserId,
          updatedAt: new Date(),
        })
        .where(eq(quoteRecords.id, existing.id))
        .returning()

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "saved",
        actorUserId: input.actorUserId ?? null,
        payload: {
          ownerUserId: input.ownerUserId,
          previousOwnerUserId: existing.ownerUserId,
        },
      })

      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, existing.rfqId))
        .limit(1)

      if (!quoteRow || !rfqRow) throw new Error("quote missing after owner")
      return this.assembleDetailTx(tx, quoteRow, rfqRow)
    })
  }

  async revise(input: ReviseQuoteInput): Promise<QuoteDetail> {
    return this.db.transaction(async (tx) => {
      const source = await this.assembleDetailForTx(
        tx,
        input.orgId,
        input.quoteId
      )
      if (!source) throw new QuoteNotFoundError()

      if (!quoteStatusCapabilities(source.quote.status).revisable) {
        throw new QuoteInvalidTransitionError(source.quote.status, "draft")
      }

      const [counters] = await tx
        .insert(orgCounters)
        .values({
          orgId: input.orgId,
          nextRfqSeq: 1,
          nextQuoteSeq: 2,
        })
        .onConflictDoUpdate({
          target: orgCounters.orgId,
          set: {
            nextQuoteSeq: sql`${orgCounters.nextQuoteSeq} + 1`,
            updatedAt: new Date(),
          },
        })
        .returning({ nextQuoteSeq: orgCounters.nextQuoteSeq })

      const quoteSeq = (counters?.nextQuoteSeq ?? 2) - 1
      const quoteNumber = formatDocumentNumber("Q", quoteSeq)
      const shortId = await allocateShortId(tx, input.orgId)
      const { validFrom, validTo } = defaultQuoteValidityPeriod()

      let quoteRow: typeof quoteRecords.$inferSelect | undefined
      try {
        ;[quoteRow] = await tx
          .insert(quoteRecords)
          .values({
            orgId: input.orgId,
            rfqId: source.quote.rfqId,
            quoteNumber,
            shortId,
            status: "draft",
            version: 1,
            displayCurrency: source.quote.displayCurrency,
            incoterm: source.quote.incoterm,
            commodity: source.quote.commodity,
            customerCompanyId: source.quote.customerCompanyId,
            customerNameSnapshot: source.quote.customerNameSnapshot,
            customerEmailSnapshot: source.quote.customerEmailSnapshot,
            customerCompanyType: source.quote.customerCompanyType,
            labels: source.quote.labels ?? [],
            pricingTierId: source.quote.pricingTierId,
            pricingTierNameSnapshot: source.quote.pricingTierNameSnapshot,
            ownerUserId: input.actorUserId,
            supersedesQuoteId: source.quote.id,
            validFrom,
            validTo,
            totalSellAmount: source.quote.totalSellAmount,
            totalBuyAmount: source.quote.totalBuyAmount,
            totalsAsOfVersion: 1,
          })
          .returning()
      } catch (err) {
        if (isUniqueViolation(err)) {
          throw new Error("failed to create revision: short_id collision")
        }
        throw err
      }

      if (!quoteRow) throw new Error("failed to create revision")

      await tx
        .update(rfqs)
        .set({
          currentQuoteId: quoteRow.id,
          updatedAt: new Date(),
        })
        .where(eq(rfqs.id, source.quote.rfqId))

      for (const lane of source.lanes) {
        const [laneRow] = await tx
          .insert(lanes)
          .values({
            quoteId: quoteRow.id,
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
              quoteId: quoteRow.id,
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
          quoteId: quoteRow.id,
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

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: quoteRow.id,
        type: "revised",
        actorUserId: input.actorUserId,
        payload: {
          supersedesQuoteId: source.quote.id,
          sourceQuoteNumber: source.quote.quoteNumber,
        },
      })
      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: source.quote.id,
        type: "revised",
        actorUserId: input.actorUserId,
        payload: {
          revisionQuoteId: quoteRow.id,
          revisionQuoteNumber: quoteNumber,
        },
      })

      const [rfqRow] = await tx
        .select()
        .from(rfqs)
        .where(eq(rfqs.id, source.quote.rfqId))
        .limit(1)
      if (!rfqRow) throw new Error("rfq missing after revise")
      return this.assembleDetailTx(tx, quoteRow, rfqRow)
    })
  }

  async listEvents(
    orgId: string,
    quoteId: string
  ): Promise<QuoteEventRecord[]> {
    const quote = await this.db
      .select({ id: quoteRecords.id })
      .from(quoteRecords)
      .where(and(eq(quoteRecords.id, quoteId), eq(quoteRecords.orgId, orgId)))
      .limit(1)
    if (!quote[0]) throw new QuoteNotFoundError()

    const rows = await this.db
      .select()
      .from(quoteEvents)
      .where(eq(quoteEvents.quoteId, quoteId))
      .orderBy(desc(quoteEvents.createdAt))

    return rows.map((row) => ({
      id: row.id,
      orgId: row.orgId,
      quoteId: row.quoteId,
      type: row.type,
      actorUserId: row.actorUserId,
      payload: (row.payload as Record<string, unknown> | null) ?? null,
      createdAt: row.createdAt,
    }))
  }

  async createBookingRequest(
    input: CreateBookingRequestInput
  ): Promise<BookingRequestRecord> {
    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(quoteRecords)
        .where(
          and(
            eq(quoteRecords.id, input.quoteId),
            eq(quoteRecords.orgId, input.orgId)
          )
        )
        .limit(1)
      if (!existing) throw new QuoteNotFoundError()

      if (!quoteStatusCapabilities(existing.status).canCreateBooking) {
        throw new QuoteInvalidTransitionError(existing.status, "booking")
      }

      const [latestSend] = await tx
        .select()
        .from(quoteSends)
        .where(eq(quoteSends.quoteId, existing.id))
        .orderBy(desc(quoteSends.sentAt))
        .limit(1)

      const [booking] = await tx
        .insert(bookingRequests)
        .values({
          orgId: input.orgId,
          quoteId: existing.id,
          quoteSendId: latestSend?.id ?? null,
          channel: input.channel,
          status: "draft",
          notes: input.notes ?? null,
          createdByUserId: input.actorUserId,
        })
        .returning()
      if (!booking) throw new Error("failed to create booking request")

      const wantedIds = input.chargeLineIds ?? []
      const lineRows = await tx
        .select()
        .from(chargeLines)
        .where(eq(chargeLines.quoteId, existing.id))

      const selected =
        wantedIds.length === 0
          ? lineRows.filter((l) => l.includedInTotal)
          : lineRows.filter((l) => wantedIds.includes(l.id))

      const insertedLines = []
      for (const line of selected) {
        const [row] = await tx
          .insert(bookingRequestLines)
          .values({
            bookingRequestId: booking.id,
            chargeLineId: line.id,
            nameSnapshot: line.name,
            sellAmountSnapshot: line.sellAmount,
            currencySnapshot: line.currency,
          })
          .returning()
        if (row) insertedLines.push(row)
      }

      await appendEvent(tx, {
        orgId: input.orgId,
        quoteId: existing.id,
        type: "booking_requested",
        actorUserId: input.actorUserId,
        payload: {
          bookingRequestId: booking.id,
          channel: input.channel,
          lineCount: insertedLines.length,
        },
      })

      return {
        id: booking.id,
        orgId: booking.orgId,
        quoteId: booking.quoteId,
        quoteSendId: booking.quoteSendId,
        channel: booking.channel,
        status: booking.status,
        notes: booking.notes,
        createdByUserId: booking.createdByUserId,
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
        lines: insertedLines.map((row) => ({
          id: row.id,
          bookingRequestId: row.bookingRequestId,
          chargeLineId: row.chargeLineId,
          nameSnapshot: row.nameSnapshot,
          sellAmountSnapshot: row.sellAmountSnapshot,
          currencySnapshot: row.currencySnapshot,
        })),
      }
    })
  }

  async listBookingRequests(
    orgId: string,
    quoteId: string
  ): Promise<BookingRequestRecord[]> {
    const [existing] = await this.db
      .select({ id: quoteRecords.id })
      .from(quoteRecords)
      .where(and(eq(quoteRecords.id, quoteId), eq(quoteRecords.orgId, orgId)))
      .limit(1)
    if (!existing) throw new QuoteNotFoundError()

    const bookings = await this.db
      .select()
      .from(bookingRequests)
      .where(eq(bookingRequests.quoteId, quoteId))
      .orderBy(desc(bookingRequests.createdAt))

    const result: BookingRequestRecord[] = []
    for (const booking of bookings) {
      const lines = await this.db
        .select()
        .from(bookingRequestLines)
        .where(eq(bookingRequestLines.bookingRequestId, booking.id))
      result.push({
        id: booking.id,
        orgId: booking.orgId,
        quoteId: booking.quoteId,
        quoteSendId: booking.quoteSendId,
        channel: booking.channel,
        status: booking.status,
        notes: booking.notes,
        createdByUserId: booking.createdByUserId,
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt,
        lines: lines.map((row) => ({
          id: row.id,
          bookingRequestId: row.bookingRequestId,
          chargeLineId: row.chargeLineId,
          nameSnapshot: row.nameSnapshot,
          sellAmountSnapshot: row.sellAmountSnapshot,
          currencySnapshot: row.currencySnapshot,
        })),
      })
    }
    return result
  }

  async getLatestQuoteSend(
    orgId: string,
    quoteId: string
  ): Promise<{ id: string; pdfStorageKey: string | null } | null> {
    const [existing] = await this.db
      .select({ id: quoteRecords.id })
      .from(quoteRecords)
      .where(and(eq(quoteRecords.id, quoteId), eq(quoteRecords.orgId, orgId)))
      .limit(1)
    if (!existing) throw new QuoteNotFoundError()

    const [latest] = await this.db
      .select({
        id: quoteSends.id,
        pdfStorageKey: quoteSends.pdfStorageKey,
      })
      .from(quoteSends)
      .where(eq(quoteSends.quoteId, quoteId))
      .orderBy(desc(quoteSends.sentAt))
      .limit(1)

    return latest ?? null
  }

  async setPdfStorageKey(input: {
    orgId: string
    quoteId: string
    quoteSendId: string
    storageKey: string
  }): Promise<{ quoteSendId: string }> {
    const [existing] = await this.db
      .select({ id: quoteRecords.id })
      .from(quoteRecords)
      .where(
        and(
          eq(quoteRecords.id, input.quoteId),
          eq(quoteRecords.orgId, input.orgId)
        )
      )
      .limit(1)
    if (!existing) throw new QuoteNotFoundError()

    const [updated] = await this.db
      .update(quoteSends)
      .set({ pdfStorageKey: input.storageKey })
      .where(
        and(
          eq(quoteSends.id, input.quoteSendId),
          eq(quoteSends.quoteId, input.quoteId)
        )
      )
      .returning({ id: quoteSends.id })

    if (!updated) {
      throw new QuoteInvalidTransitionError("draft", "sent")
    }

    return { quoteSendId: updated.id }
  }

  private async assembleDetailForTx(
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
    return this.assembleDetailTx(tx, quoteRow, rfqRow)
  }

  private async assembleDetailTx(
    db: Pick<Db, "select">,
    quoteRow: typeof quoteRecords.$inferSelect,
    rfqRow: typeof rfqs.$inferSelect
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
}

export class QuoteNotFoundError extends Error {
  constructor() {
    super("quote_not_found")
    this.name = "QuoteNotFoundError"
  }
}

export class QuoteNotEditableError extends Error {
  constructor(readonly status: string) {
    super("quote_not_editable")
    this.name = "QuoteNotEditableError"
  }
}

export class QuoteInvalidTransitionError extends Error {
  constructor(
    readonly from: string,
    readonly to: string
  ) {
    super("quote_invalid_transition")
    this.name = "QuoteInvalidTransitionError"
  }
}
