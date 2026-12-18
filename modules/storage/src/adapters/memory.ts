import type { StoragePort } from "../port"

/** In-process object store for local/template runs. */
export class MemoryStorageAdapter implements StoragePort {
  readonly #objects = new Map<
    string,
    { body: Uint8Array; contentType?: string }
  >()

  async putObject(
    key: string,
    body: Uint8Array | string,
    contentType?: string
  ): Promise<void> {
    const bytes =
      typeof body === "string" ? new TextEncoder().encode(body) : body
    this.#objects.set(key, { body: bytes, contentType })
  }

  async getSignedGetUrl(
    key: string,
    _expiresInSeconds?: number
  ): Promise<string> {
    if (!this.#objects.has(key)) {
      throw new Error(`object_not_found: ${key}`)
    }
    return `memory://${encodeURIComponent(key)}`
  }

  async deleteObject(key: string): Promise<void> {
    this.#objects.delete(key)
  }
}
