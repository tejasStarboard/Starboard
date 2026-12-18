import type { FlagContext, FlagDefinition } from "@workspace/feature-flags"

import type { FlagService } from "../services/flag.service"

/** Use-case orchestration for feature flags. */
export class FlagsManager {
  constructor(private readonly flagService: FlagService) {}

  listFlags(): Promise<FlagDefinition[]> {
    return this.flagService.list()
  }

  getFlag(key: string): Promise<FlagDefinition | null> {
    return this.flagService.get(key)
  }

  async upsertFlag(
    pathKey: string,
    flag: FlagDefinition
  ): Promise<FlagDefinition> {
    if (flag.key !== pathKey) {
      throw new FlagKeyMismatchError(pathKey, flag.key)
    }
    return this.flagService.upsert(flag)
  }

  deleteFlag(key: string): Promise<boolean> {
    return this.flagService.delete(key)
  }

  async evaluate(
    key: string,
    context: FlagContext = {}
  ): Promise<{ key: string; enabled: boolean }> {
    const enabled = await this.flagService.evaluate(key, context)
    return { key, enabled }
  }

  getOverride(orgId: string, key: string) {
    return this.flagService.getOverride(orgId, key)
  }

  upsertOverride(input: { orgId: string; key: string; enabled: boolean }) {
    return this.flagService.upsertOverride(input)
  }

  deleteOverride(orgId: string, key: string) {
    return this.flagService.deleteOverride(orgId, key)
  }
}

export class FlagKeyMismatchError extends Error {
  constructor(
    readonly pathKey: string,
    readonly bodyKey: string
  ) {
    super(`Flag key mismatch: path=${pathKey} body=${bodyKey}`)
    this.name = "FlagKeyMismatchError"
  }
}
