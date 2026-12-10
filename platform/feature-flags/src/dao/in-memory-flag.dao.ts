import type { FlagDefinition } from "@workspace/feature-flags"

import type { FlagDao } from "./flag.dao"

export class InMemoryFlagDao implements FlagDao {
  readonly #flags = new Map<string, FlagDefinition>()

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
}
