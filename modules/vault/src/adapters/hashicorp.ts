import { FetchHttpClient, type HttpClient } from "@workspace/module-kit"

import type { VaultPort } from "../port"

export type HashicorpVaultOptions = {
  address: string
  token: string
  /** KV v2 mount path. Defaults to `secret` (Vault -dev default). */
  mount?: string
  http?: HttpClient
}

type VaultReadResponse = {
  data?: {
    data?: Record<string, unknown>
  }
}

type VaultListResponse = {
  data?: {
    keys?: string[]
  }
}

const VALUE_KEY = "value"

export class HashicorpVaultAdapter implements VaultPort {
  readonly #address: string
  readonly #token: string
  readonly #mount: string
  readonly #http: HttpClient

  constructor(options: HashicorpVaultOptions) {
    this.#address = options.address.replace(/\/$/, "")
    this.#token = options.token
    this.#mount = (options.mount ?? "secret").replace(/^\/|\/$/g, "")
    this.#http = options.http ?? new FetchHttpClient()
  }

  async getSecret(path: string): Promise<string | null> {
    const res = await this.#request(
      "GET",
      `/v1/${this.#mount}/data/${this.#encodePath(path)}`
    )
    if (res.status === 404) return null
    if (!res.ok) {
      throw new Error(`Vault get failed: ${res.status}`)
    }
    const body = (await res.json()) as VaultReadResponse
    const data = body.data?.data
    if (!data) return null
    if (typeof data[VALUE_KEY] === "string") {
      return data[VALUE_KEY]
    }
    return JSON.stringify(data)
  }

  async setSecret(path: string, value: string): Promise<void> {
    const res = await this.#request(
      "POST",
      `/v1/${this.#mount}/data/${this.#encodePath(path)}`,
      { data: { [VALUE_KEY]: value } }
    )
    if (!res.ok) {
      throw new Error(`Vault set failed: ${res.status}`)
    }
  }

  async deleteSecret(path: string): Promise<void> {
    const res = await this.#request(
      "DELETE",
      `/v1/${this.#mount}/data/${this.#encodePath(path)}`
    )
    if (!res.ok && res.status !== 404) {
      throw new Error(`Vault delete failed: ${res.status}`)
    }
  }

  async listSecrets(prefix?: string): Promise<string[]> {
    const base = this.#normalizePrefix(prefix)
    const results: string[] = []
    await this.#listRecursive(base, results)
    return results.sort()
  }

  async #listRecursive(path: string, out: string[]): Promise<void> {
    const keys = await this.#listKeys(path)
    for (const key of keys) {
      const isDir = key.endsWith("/")
      const name = isDir ? key.slice(0, -1) : key
      const full = path ? `${path}/${name}` : name
      if (isDir) {
        await this.#listRecursive(full, out)
      } else {
        out.push(full)
      }
    }
  }

  async #listKeys(path: string): Promise<string[]> {
    const suffix = path ? `/${this.#encodePath(path)}` : ""
    const res = await this.#request(
      "GET",
      `/v1/${this.#mount}/metadata${suffix}?list=true`
    )
    if (res.status === 404) return []
    if (!res.ok) {
      throw new Error(`Vault list failed: ${res.status}`)
    }
    const body = (await res.json()) as VaultListResponse
    return body.data?.keys ?? []
  }

  async #request(
    method: string,
    path: string,
    body?: unknown
  ): Promise<Response> {
    return this.#http.fetch(`${this.#address}${path}`, {
      method,
      headers: {
        "X-Vault-Token": this.#token,
        ...(body !== undefined
          ? { "content-type": "application/json" }
          : undefined),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  }

  #encodePath(path: string): string {
    return path
      .replace(/^\/+|\/+$/g, "")
      .split("/")
      .filter(Boolean)
      .map(encodeURIComponent)
      .join("/")
  }

  #normalizePrefix(prefix?: string): string {
    if (prefix === undefined || prefix === "") return ""
    return prefix.replace(/^\/+|\/+$/g, "")
  }
}
