import type { VaultPort } from "../port"

export class MemoryVaultAdapter implements VaultPort {
  readonly #store = new Map<string, string>()

  constructor(seed?: Record<string, string>) {
    if (seed) {
      for (const [path, value] of Object.entries(seed)) {
        this.#store.set(path, value)
      }
    }
  }

  async getSecret(path: string): Promise<string | null> {
    return this.#store.get(path) ?? null
  }

  async setSecret(path: string, value: string): Promise<void> {
    this.#store.set(path, value)
  }

  async deleteSecret(path: string): Promise<void> {
    this.#store.delete(path)
  }

  async listSecrets(prefix?: string): Promise<string[]> {
    const keys = [...this.#store.keys()]
    if (prefix === undefined || prefix === "") {
      return keys.sort()
    }
    return keys.filter((key) => key.startsWith(prefix)).sort()
  }
}
