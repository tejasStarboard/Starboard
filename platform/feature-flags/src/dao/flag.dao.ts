import type { FlagDefinition } from "@workspace/feature-flags"

/** Persistence contract for flag definitions. */
export interface FlagDao {
  list(): Promise<FlagDefinition[]>
  get(key: string): Promise<FlagDefinition | null>
  upsert(flag: FlagDefinition): Promise<FlagDefinition>
  delete(key: string): Promise<boolean>
  /** Optional per-org override (Drizzle DAO). */
  getOverride?(orgId: string, key: string): Promise<{ enabled: boolean } | null>
  upsertOverride?(input: {
    orgId: string
    key: string
    enabled: boolean
  }): Promise<void>
  deleteOverride?(orgId: string, key: string): Promise<boolean>
}
