import type { Db } from "@workspace/db"
import { quoteRecords } from "@workspace/db/schema/quotes"
import { and, count, desc, eq, ilike, sql } from "drizzle-orm"

export type CustomerSearchInput = {
  q?: string
  limit?: number
}

export class QuoteMetaDao {
  constructor(private readonly db: Db) {}

  async listCustomers(orgId: string): Promise<string[]> {
    const rows = await this.db
      .select({ name: quoteRecords.customerNameSnapshot })
      .from(quoteRecords)
      .where(eq(quoteRecords.orgId, orgId))

    const names = new Map<string, string>()
    for (const row of rows) {
      const name = row.name?.trim()
      if (name) names.set(name.toLowerCase(), name)
    }
    return [...names.values()].sort((a, b) => a.localeCompare(b))
  }

  async searchCustomers(
    orgId: string,
    input: CustomerSearchInput = {}
  ): Promise<string[]> {
    const q = input.q?.trim() ?? ""
    const limit = q
      ? Math.min(Math.max(input.limit ?? 20, 1), 50)
      : Math.min(Math.max(input.limit ?? 5, 1), 5)

    const conditions = [
      eq(quoteRecords.orgId, orgId),
      sql`trim(${quoteRecords.customerNameSnapshot}) <> ''`,
    ]
    if (q) {
      conditions.push(ilike(quoteRecords.customerNameSnapshot, `%${q}%`))
    }

    const rows = await this.db
      .select({
        name: sql<string>`min(trim(${quoteRecords.customerNameSnapshot}))`,
        quoteCount: count(),
        lastUsed: sql<Date>`max(${quoteRecords.updatedAt})`,
      })
      .from(quoteRecords)
      .where(and(...conditions))
      .groupBy(sql`lower(trim(${quoteRecords.customerNameSnapshot}))`)
      .orderBy(desc(count()), desc(sql`max(${quoteRecords.updatedAt})`))
      .limit(limit)

    return rows
      .map((row) => row.name?.trim())
      .filter((name): name is string => Boolean(name))
  }

  async listLabels(orgId: string): Promise<string[]> {
    const rows = await this.db
      .select({ labels: quoteRecords.labels })
      .from(quoteRecords)
      .where(eq(quoteRecords.orgId, orgId))

    const labels = new Map<string, string>()
    for (const row of rows) {
      for (const label of row.labels ?? []) {
        const trimmed = label.trim()
        if (trimmed) labels.set(trimmed.toLowerCase(), trimmed)
      }
    }
    return [...labels.values()].sort((a, b) => a.localeCompare(b))
  }
}
