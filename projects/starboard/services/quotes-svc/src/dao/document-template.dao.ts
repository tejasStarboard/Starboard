import type { Db } from "@workspace/db"
import { documentTemplates } from "@workspace/db/schema/documents"
import type { JsonObject } from "@workspace/module-kit"
import { and, desc, eq } from "drizzle-orm"

export type DocumentTemplateRecord = {
  id: string
  orgId: string
  packId: string
  name: string
  isDefault: boolean
  document: JsonObject
  createdAt: Date
  updatedAt: Date
}

function mapRow(
  row: typeof documentTemplates.$inferSelect
): DocumentTemplateRecord {
  return {
    id: row.id,
    orgId: row.orgId,
    packId: row.packId,
    name: row.name,
    isDefault: row.isDefault,
    document: row.document,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export class DocumentTemplateDao {
  constructor(private readonly db: Db) {}

  async list(orgId: string, packId: string): Promise<DocumentTemplateRecord[]> {
    const rows = await this.db
      .select()
      .from(documentTemplates)
      .where(
        and(
          eq(documentTemplates.orgId, orgId),
          eq(documentTemplates.packId, packId)
        )
      )
      .orderBy(desc(documentTemplates.updatedAt))
    return rows.map(mapRow)
  }

  async get(orgId: string, id: string): Promise<DocumentTemplateRecord | null> {
    const [row] = await this.db
      .select()
      .from(documentTemplates)
      .where(
        and(eq(documentTemplates.orgId, orgId), eq(documentTemplates.id, id))
      )
      .limit(1)
    return row ? mapRow(row) : null
  }

  async getDefault(
    orgId: string,
    packId: string
  ): Promise<DocumentTemplateRecord | null> {
    const [row] = await this.db
      .select()
      .from(documentTemplates)
      .where(
        and(
          eq(documentTemplates.orgId, orgId),
          eq(documentTemplates.packId, packId),
          eq(documentTemplates.isDefault, true)
        )
      )
      .limit(1)
    return row ? mapRow(row) : null
  }

  async insert(input: {
    orgId: string
    packId: string
    name: string
    isDefault: boolean
    document: JsonObject
  }): Promise<DocumentTemplateRecord> {
    const [row] = await this.db
      .insert(documentTemplates)
      .values(input)
      .returning()
    if (!row) throw new Error("failed to create template")
    return mapRow(row)
  }

  async update(
    orgId: string,
    id: string,
    patch: {
      name?: string
      document?: JsonObject
      isDefault?: boolean
    }
  ): Promise<DocumentTemplateRecord | null> {
    const [row] = await this.db
      .update(documentTemplates)
      .set({ ...patch, updatedAt: new Date() })
      .where(
        and(eq(documentTemplates.orgId, orgId), eq(documentTemplates.id, id))
      )
      .returning()
    return row ? mapRow(row) : null
  }

  async clearDefault(orgId: string, packId: string): Promise<void> {
    await this.db
      .update(documentTemplates)
      .set({ isDefault: false, updatedAt: new Date() })
      .where(
        and(
          eq(documentTemplates.orgId, orgId),
          eq(documentTemplates.packId, packId),
          eq(documentTemplates.isDefault, true)
        )
      )
  }

  async delete(orgId: string, id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(documentTemplates)
      .where(
        and(eq(documentTemplates.orgId, orgId), eq(documentTemplates.id, id))
      )
      .returning({ id: documentTemplates.id })
    return deleted.length > 0
  }
}
