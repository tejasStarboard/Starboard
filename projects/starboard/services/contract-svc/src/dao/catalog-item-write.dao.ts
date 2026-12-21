import type { Db } from "@workspace/db"
import {
  catalogItems,
  type CatalogItemInsert,
} from "@workspace/db/schema/catalog"
import { and, eq } from "drizzle-orm"

export class CatalogItemWriteDao {
  constructor(private readonly db: Db) {}

  async create(values: CatalogItemInsert) {
    const [row] = await this.db.insert(catalogItems).values(values).returning()
    if (!row) throw new Error("failed to create catalog item")
    return row
  }

  async update(
    orgId: string,
    id: string,
    values: Partial<
      Pick<
        CatalogItemInsert,
        "name" | "status" | "isActive" | "validFrom" | "validTo" | "details"
      >
    >
  ) {
    const [row] = await this.db
      .update(catalogItems)
      .set({ ...values, updatedAt: new Date() })
      .where(and(eq(catalogItems.orgId, orgId), eq(catalogItems.id, id)))
      .returning()
    return row ?? null
  }

  async remove(orgId: string, id: string) {
    const [row] = await this.db
      .delete(catalogItems)
      .where(and(eq(catalogItems.orgId, orgId), eq(catalogItems.id, id)))
      .returning({ id: catalogItems.id })
    return Boolean(row)
  }
}
