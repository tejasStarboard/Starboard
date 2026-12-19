import type { Db } from "@workspace/db"
import { pricingTiers, type PricingTierRow } from "@workspace/db/schema/quotes"
import { and, desc, eq } from "drizzle-orm"

export type PricingTierRecord = {
  id: string
  orgId: string
  name: string
  isGlobalDefault: boolean
  marginMode: string
  marginValue: string
  minMarginPct: string | null
  maxMarginPct: string | null
  currency: string
  createdAt: Date
  updatedAt: Date
}

export type PricingTierWrite = {
  orgId: string
  name: string
  isGlobalDefault?: boolean
  marginMode?: string
  marginValue?: string
  minMarginPct?: string | null
  maxMarginPct?: string | null
  currency?: string
}

export type PricingTierUpdate = {
  name?: string
  isGlobalDefault?: boolean
  marginMode?: string
  marginValue?: string
  minMarginPct?: string | null
  maxMarginPct?: string | null
  currency?: string
}

export interface PricingTierDao {
  listByOrg(orgId: string): Promise<PricingTierRecord[]>
  getById(orgId: string, id: string): Promise<PricingTierRecord | null>
  getDefault(orgId: string): Promise<PricingTierRecord | null>
  create(input: PricingTierWrite): Promise<PricingTierRecord>
  update(
    orgId: string,
    id: string,
    patch: PricingTierUpdate
  ): Promise<PricingTierRecord | null>
  delete(orgId: string, id: string): Promise<boolean>
}

function mapRow(row: PricingTierRow): PricingTierRecord {
  return {
    id: row.id,
    orgId: row.orgId,
    name: row.name,
    isGlobalDefault: row.isGlobalDefault,
    marginMode: row.marginMode,
    marginValue: row.marginValue,
    minMarginPct: row.minMarginPct,
    maxMarginPct: row.maxMarginPct,
    currency: row.currency,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

export const PricingTierDao = class implements PricingTierDao {
  constructor(private readonly db: Db) {}

  async listByOrg(orgId: string): Promise<PricingTierRecord[]> {
    const rows = await this.db
      .select()
      .from(pricingTiers)
      .where(eq(pricingTiers.orgId, orgId))
      .orderBy(desc(pricingTiers.isGlobalDefault), pricingTiers.name)
    return rows.map(mapRow)
  }

  async getById(orgId: string, id: string): Promise<PricingTierRecord | null> {
    const [row] = await this.db
      .select()
      .from(pricingTiers)
      .where(and(eq(pricingTiers.id, id), eq(pricingTiers.orgId, orgId)))
      .limit(1)
    return row ? mapRow(row) : null
  }

  async getDefault(orgId: string): Promise<PricingTierRecord | null> {
    const [row] = await this.db
      .select()
      .from(pricingTiers)
      .where(
        and(
          eq(pricingTiers.orgId, orgId),
          eq(pricingTiers.isGlobalDefault, true)
        )
      )
      .limit(1)
    return row ? mapRow(row) : null
  }

  async create(input: PricingTierWrite): Promise<PricingTierRecord> {
    return this.db.transaction(async (tx) => {
      if (input.isGlobalDefault) {
        await tx
          .update(pricingTiers)
          .set({ isGlobalDefault: false, updatedAt: new Date() })
          .where(eq(pricingTiers.orgId, input.orgId))
      }

      const [row] = await tx
        .insert(pricingTiers)
        .values({
          orgId: input.orgId,
          name: input.name,
          isGlobalDefault: input.isGlobalDefault ?? false,
          marginMode: input.marginMode ?? "percentage",
          marginValue: input.marginValue ?? "10",
          minMarginPct: input.minMarginPct ?? null,
          maxMarginPct: input.maxMarginPct ?? null,
          currency: input.currency ?? "USD",
        })
        .returning()

      if (!row) throw new Error("failed to create pricing tier")
      return mapRow(row)
    })
  }

  async update(
    orgId: string,
    id: string,
    patch: PricingTierUpdate
  ): Promise<PricingTierRecord | null> {
    return this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(pricingTiers)
        .where(and(eq(pricingTiers.id, id), eq(pricingTiers.orgId, orgId)))
        .limit(1)
      if (!existing) return null

      if (patch.isGlobalDefault === true) {
        await tx
          .update(pricingTiers)
          .set({ isGlobalDefault: false, updatedAt: new Date() })
          .where(eq(pricingTiers.orgId, orgId))
      }

      const [row] = await tx
        .update(pricingTiers)
        .set({
          ...(patch.name !== undefined ? { name: patch.name } : {}),
          ...(patch.isGlobalDefault !== undefined
            ? { isGlobalDefault: patch.isGlobalDefault }
            : {}),
          ...(patch.marginMode !== undefined
            ? { marginMode: patch.marginMode }
            : {}),
          ...(patch.marginValue !== undefined
            ? { marginValue: patch.marginValue }
            : {}),
          ...(patch.minMarginPct !== undefined
            ? { minMarginPct: patch.minMarginPct }
            : {}),
          ...(patch.maxMarginPct !== undefined
            ? { maxMarginPct: patch.maxMarginPct }
            : {}),
          ...(patch.currency !== undefined ? { currency: patch.currency } : {}),
          updatedAt: new Date(),
        })
        .where(eq(pricingTiers.id, id))
        .returning()

      return row ? mapRow(row) : null
    })
  }

  async delete(orgId: string, id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(pricingTiers)
      .where(and(eq(pricingTiers.id, id), eq(pricingTiers.orgId, orgId)))
      .returning({ id: pricingTiers.id })
    return deleted.length > 0
  }
}
