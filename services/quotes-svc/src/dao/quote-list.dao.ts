import type { Db } from "@workspace/db"
import { members, user, type UserRow } from "@workspace/db/auth-schema"
import {
  lanes,
  legs,
  quoteRecords,
  rfqs,
  type LaneRow,
} from "@workspace/db/schema/quotes"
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
  type SQL,
} from "drizzle-orm"

import type {
  QuoteListFilters,
  QuoteListResult,
  QuoteOwnerOption,
} from "./quote.types"

export class QuoteListDao {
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

    type FirstLaneRow = Pick<
      LaneRow,
      | "quoteId"
      | "sortOrder"
      | "primaryServiceType"
      | "originName"
      | "originCode"
      | "destinationName"
      | "destinationCode"
    >
    const laneByQuote = new Map<string, FirstLaneRow>()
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

    return rows.map((row: Pick<UserRow, "id" | "name" | "email">) => ({
      id: row.id,
      name: row.name.trim() || row.id,
      email: row.email.trim(),
    }))
  }
}
