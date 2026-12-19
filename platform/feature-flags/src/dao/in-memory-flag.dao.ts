import type { FlagDefinition } from "@workspace/feature-flags"

import type { FlagDao } from "./flag.dao"

export class InMemoryFlagDao implements FlagDao {
  readonly #flags = new Map<string, FlagDefinition>()
  readonly #overrides = new Map<string, boolean>()

  constructor(seed: FlagDefinition[] = []) {
    for (const flag of seed) {
      this.#flags.set(flag.key, structuredClone(flag))
    }
  }

  async list(): Promise<FlagDefinition[]> {
    return [...this.#flags.values()].map((flag) => structuredClone(flag))
  }

  async get(key: string): Promise<FlagDefinition | null> {
    const flag = this.#flags.get(key)
    return flag ? structuredClone(flag) : null
  }

  async upsert(flag: FlagDefinition): Promise<FlagDefinition> {
    const next = structuredClone(flag)
    this.#flags.set(flag.key, next)
    return structuredClone(next)
  }

  async delete(key: string): Promise<boolean> {
    return this.#flags.delete(key)
  }

  async getOverride(
    orgId: string,
    key: string
  ): Promise<{ enabled: boolean } | null> {
    const enabled = this.#overrides.get(`${orgId}:${key}`)
    return enabled === undefined ? null : { enabled }
  }

  async upsertOverride(input: {
    orgId: string
    key: string
    enabled: boolean
  }): Promise<void> {
    this.#overrides.set(`${input.orgId}:${input.key}`, input.enabled)
  }

  async deleteOverride(orgId: string, key: string): Promise<boolean> {
    return this.#overrides.delete(`${orgId}:${key}`)
  }
}
