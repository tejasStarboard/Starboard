import { flagOverrides, flags, type Db, type FlagRow } from "@workspace/db"
import type { FlagDefinition } from "@workspace/feature-flags"
import { and, eq } from "drizzle-orm"

/** Persistence contract for flag definitions. */
export interface FlagDao {
  list(): Promise<FlagDefinition[]>
  get(key: string): Promise<FlagDefinition | null>
  upsert(flag: FlagDefinition): Promise<FlagDefinition>
  delete(key: string): Promise<boolean>
  /** Per-org override. */
  getOverride(orgId: string, key: string): Promise<{ enabled: boolean } | null>
  upsertOverride(input: {
    orgId: string
    key: string
    enabled: boolean
  }): Promise<void>
  deleteOverride(orgId: string, key: string): Promise<boolean>
}

function toDefinition(row: FlagRow): FlagDefinition {
  return {
    key: row.key,
    enabled: row.enabled,
    description: row.description ?? undefined,
    percentage: row.percentage,
  }
}

export const FlagDao = class implements FlagDao {
  constructor(private readonly db: Db) {}

  async list(): Promise<FlagDefinition[]> {
    const rows = await this.db.select().from(flags)
    return rows.map(toDefinition)
  }

  async get(key: string): Promise<FlagDefinition | null> {
    const [row] = await this.db
      .select()
      .from(flags)
      .where(eq(flags.key, key))
      .limit(1)
    return row ? toDefinition(row) : null
  }

  async upsert(flag: FlagDefinition): Promise<FlagDefinition> {
    const [row] = await this.db
      .insert(flags)
      .values({
        key: flag.key,
        enabled: flag.enabled,
        description: flag.description,
        percentage: flag.percentage ?? 0,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: flags.key,
        set: {
          enabled: flag.enabled,
          description: flag.description,
          percentage: flag.percentage ?? 0,
          updatedAt: new Date(),
        },
      })
      .returning()
    if (!row) throw new Error("flag_upsert_failed")
    return toDefinition(row)
  }

  async delete(key: string): Promise<boolean> {
    const deleted = await this.db
      .delete(flags)
      .where(eq(flags.key, key))
      .returning()
    return deleted.length > 0
  }

  async getOverride(
    orgId: string,
    key: string
  ): Promise<{ enabled: boolean } | null> {
    const [row] = await this.db
      .select()
      .from(flagOverrides)
      .where(and(eq(flagOverrides.orgId, orgId), eq(flagOverrides.key, key)))
      .limit(1)
    return row ? { enabled: row.enabled } : null
  }

  async upsertOverride(input: {
    orgId: string
    key: string
    enabled: boolean
  }): Promise<void> {
    await this.db
      .insert(flagOverrides)
      .values({
        orgId: input.orgId,
        key: input.key,
        enabled: input.enabled,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [flagOverrides.orgId, flagOverrides.key],
        set: { enabled: input.enabled, updatedAt: new Date() },
      })
  }

  async deleteOverride(orgId: string, key: string): Promise<boolean> {
    const deleted = await this.db
      .delete(flagOverrides)
      .where(and(eq(flagOverrides.orgId, orgId), eq(flagOverrides.key, key)))
      .returning({ id: flagOverrides.id })
    return deleted.length > 0
  }
}
