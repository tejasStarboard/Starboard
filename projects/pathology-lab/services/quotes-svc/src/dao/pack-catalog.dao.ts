import type { Db } from "@workspace/db"
import {
  fieldDefs,
  layouts,
  objectDefs,
  orgPacks,
  packs,
  type PackKind,
} from "@workspace/db/schema/packs"
import type { JsonObject } from "@workspace/module-kit"
import type {
  InstalledPackSummary,
  PackCatalog,
  PackDetails,
  PackFieldType,
  PackLayoutKind,
} from "@pathology-lab/quotes"
import { and, asc, eq, inArray } from "drizzle-orm"

function asDetails(value: unknown): PackDetails {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as PackDetails
  }
  return {}
}

function asJson(value: PackDetails): JsonObject {
  return JSON.parse(JSON.stringify(value)) as JsonObject
}

export class PackCatalogDao {
  constructor(
    private readonly db: Db,
    private readonly packKind: PackKind
  ) {}

  async upsertCatalog(catalog: PackCatalog): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .insert(packs)
        .values({
          kind: this.packKind,
          id: catalog.id,
          label: catalog.label,
          version: catalog.version,
          details: asJson(catalog.details),
        })
        .onConflictDoUpdate({
          target: [packs.kind, packs.id],
          set: {
            label: catalog.label,
            version: catalog.version,
            details: asJson(catalog.details),
            updatedAt: new Date(),
          },
        })

      for (const object of catalog.objects) {
        const [objectRow] = await tx
          .insert(objectDefs)
          .values({
            packKind: this.packKind,
            packId: catalog.id,
            key: object.key,
            label: object.label,
            sortOrder: object.sortOrder,
            details: asJson(object.details),
          })
          .onConflictDoUpdate({
            target: [objectDefs.packKind, objectDefs.packId, objectDefs.key],
            set: {
              label: object.label,
              sortOrder: object.sortOrder,
              details: asJson(object.details),
              updatedAt: new Date(),
            },
          })
          .returning({ id: objectDefs.id })

        const objectId =
          objectRow?.id ??
          (
            await tx
              .select({ id: objectDefs.id })
              .from(objectDefs)
              .where(
                and(
                  eq(objectDefs.packKind, this.packKind),
                  eq(objectDefs.packId, catalog.id),
                  eq(objectDefs.key, object.key)
                )
              )
              .limit(1)
          )[0]?.id

        if (!objectId) throw new Error(`failed to upsert object ${object.key}`)

        for (const field of object.fields) {
          await tx
            .insert(fieldDefs)
            .values({
              objectDefId: objectId,
              key: field.key,
              label: field.label,
              fieldType: field.fieldType,
              required: field.required,
              filterable: field.filterable,
              hidden: field.hidden,
              sortOrder: field.sortOrder,
              details: asJson(field.details),
            })
            .onConflictDoUpdate({
              target: [fieldDefs.objectDefId, fieldDefs.key],
              set: {
                label: field.label,
                fieldType: field.fieldType,
                required: field.required,
                filterable: field.filterable,
                hidden: field.hidden,
                sortOrder: field.sortOrder,
                details: asJson(field.details),
                updatedAt: new Date(),
              },
            })
        }
      }

      for (const layout of catalog.layouts) {
        await tx
          .insert(layouts)
          .values({
            packKind: this.packKind,
            packId: catalog.id,
            key: layout.key,
            kind: layout.kind,
            details: asJson(layout.details),
          })
          .onConflictDoUpdate({
            target: [layouts.packKind, layouts.packId, layouts.key],
            set: {
              kind: layout.kind,
              details: asJson(layout.details),
              updatedAt: new Date(),
            },
          })
      }
    })
  }

  async ensureOrgPack(
    orgId: string,
    packId: string,
    isDefault: boolean
  ): Promise<void> {
    await this.db
      .insert(orgPacks)
      .values({ orgId, packKind: this.packKind, packId, isDefault })
      .onConflictDoNothing({
        target: [orgPacks.orgId, orgPacks.packKind, orgPacks.packId],
      })
  }

  async listInstalled(orgId: string): Promise<InstalledPackSummary[]> {
    const rows = await this.db
      .select({
        id: packs.id,
        label: packs.label,
        isDefault: orgPacks.isDefault,
      })
      .from(orgPacks)
      .innerJoin(
        packs,
        and(eq(orgPacks.packKind, packs.kind), eq(orgPacks.packId, packs.id))
      )
      .where(
        and(eq(orgPacks.orgId, orgId), eq(orgPacks.packKind, this.packKind))
      )
      .orderBy(asc(packs.label))
    return rows
  }

  async getCatalog(packId: string): Promise<PackCatalog | null> {
    const [pack] = await this.db
      .select()
      .from(packs)
      .where(and(eq(packs.kind, this.packKind), eq(packs.id, packId)))
      .limit(1)
    if (!pack) return null

    const objects = await this.db
      .select()
      .from(objectDefs)
      .where(
        and(
          eq(objectDefs.packKind, this.packKind),
          eq(objectDefs.packId, packId)
        )
      )
      .orderBy(asc(objectDefs.sortOrder), asc(objectDefs.key))

    const objectIds = objects.map((object) => object.id)
    const fields =
      objectIds.length === 0
        ? []
        : await this.db
            .select()
            .from(fieldDefs)
            .where(inArray(fieldDefs.objectDefId, objectIds))
            .orderBy(asc(fieldDefs.sortOrder), asc(fieldDefs.key))

    const packLayouts = await this.db
      .select()
      .from(layouts)
      .where(
        and(eq(layouts.packKind, this.packKind), eq(layouts.packId, packId))
      )
      .orderBy(asc(layouts.key))

    return {
      id: pack.id,
      label: pack.label,
      version: pack.version,
      details: asDetails(pack.details),
      objects: objects.map((object) => ({
        key: object.key,
        label: object.label,
        sortOrder: object.sortOrder,
        details: asDetails(object.details),
        fields: fields
          .filter((field) => field.objectDefId === object.id)
          .map((field) => ({
            key: field.key,
            label: field.label,
            fieldType: field.fieldType as PackFieldType,
            required: field.required,
            filterable: field.filterable,
            hidden: field.hidden,
            sortOrder: field.sortOrder,
            details: asDetails(field.details),
          })),
      })),
      layouts: packLayouts.map((layout) => ({
        key: layout.key,
        kind: layout.kind as PackLayoutKind,
        details: asDetails(layout.details),
      })),
    }
  }

  async isInstalled(orgId: string, packId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ packId: orgPacks.packId })
      .from(orgPacks)
      .where(
        and(
          eq(orgPacks.orgId, orgId),
          eq(orgPacks.packKind, this.packKind),
          eq(orgPacks.packId, packId)
        )
      )
      .limit(1)
    return Boolean(row)
  }
}
