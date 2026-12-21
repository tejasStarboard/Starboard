import type { Db } from "@workspace/db"
import { catalogItems } from "@workspace/db/schema/catalog"
import { and, desc, eq, ilike, or, sql } from "drizzle-orm"

export type CatalogListQuery = {
  q?: string
  status?: string
  kind?: string
}

export class CatalogItemListDao {
  constructor(private readonly db: Db) {}

  async list(orgId: string, query: CatalogListQuery = {}) {
    const conditions = [eq(catalogItems.orgId, orgId)]
    if (query.kind) conditions.push(eq(catalogItems.kind, query.kind))
    if (query.status) conditions.push(eq(catalogItems.status, query.status))
    const needle = query.q?.trim()
    if (needle) {
      const like = `%${needle}%`
      conditions.push(
        or(
          ilike(catalogItems.name, like),
          sql`${catalogItems.details}->>'carrierName' ilike ${like}`,
          sql`${catalogItems.details}->>'contractNumber' ilike ${like}`
        )!
      )
    }
    return this.db
      .select()
      .from(catalogItems)
      .where(and(...conditions))
      .orderBy(desc(catalogItems.updatedAt))
  }

  async get(orgId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(catalogItems)
      .where(and(eq(catalogItems.orgId, orgId), eq(catalogItems.id, id)))
      .limit(1)
    return row ?? null
  }
}
