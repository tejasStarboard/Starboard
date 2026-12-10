import { FetchHttpClient, type HttpClient } from "@workspace/module-kit"

import type { FeatureFlagsPort, FlagContext, FlagDefinition } from "../port"

export type HttpFeatureFlagsOptions = {
  baseUrl: string
  http?: HttpClient
}

export class HttpFeatureFlagsAdapter implements FeatureFlagsPort {
  readonly #baseUrl: string
  readonly #http: HttpClient

  constructor(options: HttpFeatureFlagsOptions) {
    this.#baseUrl = options.baseUrl.replace(/\/$/, "")
    this.#http = options.http ?? new FetchHttpClient()
  }

  async isEnabled(key: string, context: FlagContext = {}): Promise<boolean> {
    const res = await this.#http.fetch(`${this.#baseUrl}/evaluate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ key, context }),
    })
    if (!res.ok) {
      throw new Error(`Feature flags evaluate failed: ${res.status}`)
    }
    const body = (await res.json()) as { enabled: boolean }
    return body.enabled
  }

  async getFlag(key: string): Promise<FlagDefinition | null> {
    const res = await this.#http.fetch(
      `${this.#baseUrl}/flags/${encodeURIComponent(key)}`
    )
    if (res.status === 404) return null
    if (!res.ok) {
      throw new Error(`Feature flags get failed: ${res.status}`)
    }
    return (await res.json()) as FlagDefinition
  }

  async listFlags(): Promise<FlagDefinition[]> {
    const res = await this.#http.fetch(`${this.#baseUrl}/flags`)
    if (!res.ok) {
      throw new Error(`Feature flags list failed: ${res.status}`)
    }
    const body = (await res.json()) as { flags: FlagDefinition[] }
    return body.flags
  }

  async upsertFlag(flag: FlagDefinition): Promise<FlagDefinition> {
    const res = await this.#http.fetch(
      `${this.#baseUrl}/flags/${encodeURIComponent(flag.key)}`,
      {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(flag),
      }
    )
    if (!res.ok) {
      throw new Error(`Feature flags upsert failed: ${res.status}`)
    }
    return (await res.json()) as FlagDefinition
  }

  async deleteFlag(key: string): Promise<void> {
    const res = await this.#http.fetch(
      `${this.#baseUrl}/flags/${encodeURIComponent(key)}`,
      { method: "DELETE" }
    )
    if (!res.ok && res.status !== 404) {
      throw new Error(`Feature flags delete failed: ${res.status}`)
    }
  }
}
