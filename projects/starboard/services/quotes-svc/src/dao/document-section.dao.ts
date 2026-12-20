import type { Db } from "@workspace/db"
import { documentSections } from "@workspace/db/schema/documents"
import type { JsonObject } from "@workspace/module-kit"
import { and, desc, eq } from "drizzle-orm"

import type { DocumentPackKind } from "./document-template.dao"

export type DocumentSectionRecord = {
  id: string
  orgId: string
  packKind: DocumentPackKind
  packId: string
  collectionKey: string
  name: string
  document: JsonObject
  createdAt: Date
  updatedAt: Date
}

function asPackKind(value: string): DocumentPackKind {
  return value === "booking" ? "booking" : "quote"
}

function mapRow(
  row: typeof documentSections.$inferSelect
): DocumentSectionRecord {
  return {
    id: row.id,
    orgId: row.orgId,
    packKind: asPackKind(row.packKind),
    packId: row.packId,
    collectionKey: row.collectionKey,
    name: row.name,
    document: row.document,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export class DocumentSectionDao {
  constructor(private readonly db: Db) {}

  async list(
    orgId: string,
    packKind: DocumentPackKind,
    packId: string
  ): Promise<DocumentSectionRecord[]> {
    const rows = await this.db
      .select()
      .from(documentSections)
      .where(
        and(
          eq(documentSections.orgId, orgId),
          eq(documentSections.packKind, packKind),
          eq(documentSections.packId, packId)
        )
      )
      .orderBy(desc(documentSections.updatedAt))
    return rows.map(mapRow)
  }

  async get(orgId: string, id: string): Promise<DocumentSectionRecord | null> {
    const [row] = await this.db
      .select()
      .from(documentSections)
      .where(
        and(eq(documentSections.orgId, orgId), eq(documentSections.id, id))
      )
      .limit(1)
    return row ? mapRow(row) : null
  }

  async insert(input: {
    orgId: string
    packKind: DocumentPackKind
    packId: string
    collectionKey: string
    name: string
    document: JsonObject
  }): Promise<DocumentSectionRecord> {
    const [row] = await this.db
      .insert(documentSections)
      .values(input)
      .returning()
    if (!row) throw new Error("failed to create section")
    return mapRow(row)
  }

  async update(
    orgId: string,
    id: string,
    patch: { name?: string; document?: JsonObject }
  ): Promise<DocumentSectionRecord | null> {
    const [row] = await this.db
      .update(documentSections)
      .set({ ...patch, updatedAt: new Date() })
      .where(
        and(eq(documentSections.orgId, orgId), eq(documentSections.id, id))
      )
      .returning()
    return row ? mapRow(row) : null
  }

  async delete(orgId: string, id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(documentSections)
      .where(
        and(eq(documentSections.orgId, orgId), eq(documentSections.id, id))
      )
      .returning({ id: documentSections.id })
    return deleted.length > 0
  }
}
