import type { FlagDefinition } from "@workspace/feature-flags"

/** Persistence contract for flag definitions. */
export interface FlagDao {
  list(): Promise<FlagDefinition[]>
  get(key: string): Promise<FlagDefinition | null>
  upsert(flag: FlagDefinition): Promise<FlagDefinition>
  delete(key: string): Promise<boolean>
}
