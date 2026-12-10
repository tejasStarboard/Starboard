import { FetchHttpClient, type HttpClient } from "@workspace/module-kit"

export type ApiRequestOptions = {
  baseUrl: string
  getHeaders?: () => HeadersInit | Promise<HeadersInit>
  http?: HttpClient
  credentials?: RequestCredentials
}

/**
 * Shared HTTP transport — adapters depend on this abstraction, not global fetch.
 */
export class ApiHttpTransport {
  readonly #baseUrl: string
  readonly #getHeaders?: () => HeadersInit | Promise<HeadersInit>
  readonly #http: HttpClient
  readonly #credentials: RequestCredentials

  constructor(options: ApiRequestOptions) {
    this.#baseUrl = options.baseUrl.replace(/\/$/, "")
    this.#getHeaders = options.getHeaders
    this.#http = options.http ?? new FetchHttpClient()
    this.#credentials = options.credentials ?? "include"
  }

  async request<T>(path: string, init?: RequestInit): Promise<T> {
    const headers = new Headers(await this.#getHeaders?.())
    if (init?.body && !headers.has("content-type")) {
      headers.set("content-type", "application/json")
    }

    const res = await this.#http.fetch(`${this.#baseUrl}${path}`, {
      ...init,
      headers,
      credentials: this.#credentials,
    })

    if (!res.ok) {
      throw new Error(`API ${res.status} ${path}`)
    }

    return (await res.json()) as T
  }
}
