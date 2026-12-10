import { evaluateFlag } from "../evaluate"
import type { FeatureFlagsPort, FlagContext, FlagDefinition } from "../port"

export class MemoryFeatureFlagsAdapter implements FeatureFlagsPort {
  readonly #flags = new Map<string, FlagDefinition>()

  constructor(seed: FlagDefinition[] = []) {
    for (const flag of seed) {
      this.#flags.set(flag.key, flag)
    }
  }

  async isEnabled(key: string, context: FlagContext = {}): Promise<boolean> {
    return evaluateFlag(this.#flags.get(key), context)
  }

  async getFlag(key: string): Promise<FlagDefinition | null> {
    return this.#flags.get(key) ?? null
  }

  async listFlags(): Promise<FlagDefinition[]> {
    return [...this.#flags.values()]
  }

  async upsertFlag(flag: FlagDefinition): Promise<FlagDefinition> {
    this.#flags.set(flag.key, flag)
    return flag
  }

  async deleteFlag(key: string): Promise<void> {
    this.#flags.delete(key)
  }
}
