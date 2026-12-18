import { flagOverrides, flags, type Db } from "@workspace/db"
import type { JsonObject } from "@workspace/module-kit"
import { and, eq } from "drizzle-orm"

import { evaluateFlag } from "../evaluate"
import type {
  FeatureFlagsPort,
  FlagAttributeRule,
  FlagContext,
  FlagDefinition,
} from "../port"

function rulesFromJson(
  raw: unknown
): Pick<FlagDefinition, "allowUserIds" | "attributeRules"> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {}
  const obj = raw as Record<string, unknown>
  const allowUserIds = Array.isArray(obj.allowUserIds)
    ? obj.allowUserIds.filter((v): v is string => typeof v === "string")
    : undefined
  const attributeRules = Array.isArray(obj.attributeRules)
    ? (obj.attributeRules as FlagAttributeRule[])
    : undefined
  return { allowUserIds, attributeRules }
}

function toDefinition(row: typeof flags.$inferSelect): FlagDefinition {
  return {
    key: row.key,
    enabled: row.enabled,
    description: row.description ?? undefined,
    percentage: row.percentage,
    ...rulesFromJson(row.rules),
  }
}

export class DrizzleFeatureFlagsAdapter implements FeatureFlagsPort {
  constructor(private readonly db: Db) {}

  async isEnabled(key: string, context: FlagContext = {}): Promise<boolean> {
    const orgId =
      typeof context.attributes?.["orgId"] === "string"
        ? context.attributes["orgId"]
        : undefined
    if (orgId) {
      const [override] = await this.db
        .select()
        .from(flagOverrides)
        .where(and(eq(flagOverrides.orgId, orgId), eq(flagOverrides.key, key)))
        .limit(1)
      if (override) return override.enabled
    }
    const flag = await this.getFlag(key)
    return evaluateFlag(flag, context)
  }

  async getFlag(key: string): Promise<FlagDefinition | null> {
    const [row] = await this.db
      .select()
      .from(flags)
      .where(eq(flags.key, key))
      .limit(1)
    return row ? toDefinition(row) : null
  }

  async listFlags(): Promise<FlagDefinition[]> {
    const rows = await this.db.select().from(flags)
    return rows.map(toDefinition)
  }

  async upsertFlag(flag: FlagDefinition): Promise<FlagDefinition> {
    const rules: JsonObject | null =
      flag.allowUserIds || flag.attributeRules
        ? ({
            ...(flag.allowUserIds ? { allowUserIds: flag.allowUserIds } : {}),
            ...(flag.attributeRules
              ? { attributeRules: flag.attributeRules }
              : {}),
          } as JsonObject)
        : null
    const [row] = await this.db
      .insert(flags)
      .values({
        key: flag.key,
        enabled: flag.enabled,
        description: flag.description,
        percentage: flag.percentage ?? 0,
        rules,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: flags.key,
        set: {
          enabled: flag.enabled,
          description: flag.description,
          percentage: flag.percentage ?? 0,
          rules,
          updatedAt: new Date(),
        },
      })
      .returning()
    if (!row) throw new Error("flag_upsert_failed")
    return toDefinition(row)
  }

  async deleteFlag(key: string): Promise<void> {
    await this.db.delete(flags).where(eq(flags.key, key))
  }
}
