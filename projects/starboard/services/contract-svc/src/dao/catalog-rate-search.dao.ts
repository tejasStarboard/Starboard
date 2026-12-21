import type { Db } from "@workspace/db"
import { catalogItems } from "@workspace/db/schema/catalog"
import { and, eq } from "drizzle-orm"

export class CatalogRateSearchDao {
  constructor(private readonly db: Db) {}

  listActiveContracts(orgId: string) {
    return this.db
      .select()
      .from(catalogItems)
      .where(
        and(
          eq(catalogItems.orgId, orgId),
          eq(catalogItems.kind, "rate_contract"),
          eq(catalogItems.status, "active"),
          eq(catalogItems.isActive, true)
        )
      )
  }
}
