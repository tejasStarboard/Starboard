import {
  evaluateFlag,
  type FlagContext,
  type FlagDefinition,
} from "@workspace/feature-flags"

import type { FlagDao } from "../dao/flag.dao"

/** Domain logic for flags — evaluation + CRUD via DAO. */
export class FlagService {
  constructor(private readonly dao: FlagDao) {}

  list(): Promise<FlagDefinition[]> {
    return this.dao.list()
  }

  get(key: string): Promise<FlagDefinition | null> {
    return this.dao.get(key)
  }

  upsert(flag: FlagDefinition): Promise<FlagDefinition> {
    return this.dao.upsert(flag)
  }

  delete(key: string): Promise<boolean> {
    return this.dao.delete(key)
  }

  async evaluate(key: string, context: FlagContext = {}): Promise<boolean> {
    const orgId =
      typeof context.attributes?.["orgId"] === "string"
        ? context.attributes["orgId"]
        : undefined
    if (orgId && this.dao.getOverride) {
      const override = await this.dao.getOverride(orgId, key)
      if (override) return override.enabled
    }
    const flag = await this.dao.get(key)
    return evaluateFlag(flag, context)
  }

  getOverride(
    orgId: string,
    key: string
  ): Promise<{ enabled: boolean } | null> {
    if (!this.dao.getOverride) return Promise.resolve(null)
    return this.dao.getOverride(orgId, key)
  }

  async upsertOverride(input: {
    orgId: string
    key: string
    enabled: boolean
  }): Promise<void> {
    if (!this.dao.upsertOverride) {
      throw new Error("overrides_not_supported")
    }
    await this.dao.upsertOverride(input)
  }

  async deleteOverride(orgId: string, key: string): Promise<boolean> {
    if (!this.dao.deleteOverride) {
      throw new Error("overrides_not_supported")
    }
    return this.dao.deleteOverride(orgId, key)
  }
}
