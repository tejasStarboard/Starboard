import type { Db } from "@workspace/db"
import { members, user, type UserRow } from "@workspace/db/auth-schema"
import { quoteRecords, rfqs } from "@workspace/db/schema/quotes"
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm"

import { readQuoteLanes } from "./quote-details-read"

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
        details: quoteRecords.details,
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

    return {
      items: rows.map((row) => {
        const lane = [...readQuoteLanes(row.details)].sort((a, b) => {
          const left = typeof a.sortOrder === "number" ? a.sortOrder : 0
          const right = typeof b.sortOrder === "number" ? b.sortOrder : 0
          return left - right
        })[0]
        const { details: _details, ...item } = row
        return {
          ...item,
          labels: row.labels ?? [],
          ownerName: row.ownerName?.trim() || null,
          primaryServiceType:
            typeof lane?.primaryServiceType === "string"
              ? lane.primaryServiceType
              : null,
          originName:
            typeof lane?.originName === "string" ? lane.originName : null,
          originCode:
            typeof lane?.originCode === "string" ? lane.originCode : null,
          destinationName:
            typeof lane?.destinationName === "string"
              ? lane.destinationName
              : null,
          destinationCode:
            typeof lane?.destinationCode === "string"
              ? lane.destinationCode
              : null,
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
      const laneChecks: SQL[] = []
      if (modes.length > 0) {
        const modeList = sql.join(
          modes.map((mode) => sql`${mode}`),
          sql`, `
        )
        laneChecks.push(sql`(
          lower(coalesce(lane->>'primaryServiceType', '')) in (${modeList})
          or exists (
            select 1
            from jsonb_array_elements(coalesce(lane->'legs', '[]'::jsonb)) as leg
            where lower(coalesce(leg->>'serviceType', '')) in (${modeList})
          )
        )`)
      }
      if (origin) {
        const pattern = `%${origin}%`
        laneChecks.push(
          sql`(lane->>'originName' ilike ${pattern} or lane->>'originCode' ilike ${pattern})`
        )
      }
      if (destination) {
        const pattern = `%${destination}%`
        laneChecks.push(
          sql`(lane->>'destinationName' ilike ${pattern} or lane->>'destinationCode' ilike ${pattern})`
        )
      }
      if (pol) {
        laneChecks.push(sql`lane->>'originCode' ilike ${`%${pol}%`}`)
      }
      if (pod) {
        laneChecks.push(sql`lane->>'destinationCode' ilike ${`%${pod}%`}`)
      }
      conditions.push(sql`exists (
        select 1
        from jsonb_array_elements(coalesce(${quoteRecords.details}->'lanes', '[]'::jsonb)) as lane
        where ${sql.join(laneChecks, sql` and `)}
      )`)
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
