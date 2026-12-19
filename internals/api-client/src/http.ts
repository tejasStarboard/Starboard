import { FetchHttpClient, type HttpClient } from "@workspace/module-kit"

export type ApiRequestOptions = {
  baseUrl: string
  getHeaders?: () => HeadersInit | Promise<HeadersInit>
  http?: HttpClient
  credentials?: RequestCredentials
}

export class ApiHttpError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = "ApiHttpError"
    this.status = status
  }
}

async function errorMessage(res: Response, path: string): Promise<string> {
  const text = await res.text().catch(() => "")
  if (!text) return `Request failed (${res.status})`
  try {
    const body = JSON.parse(text) as { message?: string; error?: string }
    return body.message ?? body.error ?? text
  } catch {
    return text || `API ${res.status} ${path}`
  }
}

async function parseBody<T>(res: Response): Promise<T> {
  if (res.status === 204) return undefined as T
  const text = await res.text()
  if (!text) return undefined as T
  return JSON.parse(text) as T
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
    if (
      init?.body &&
      !headers.has("content-type") &&
      !(init.body instanceof FormData)
    ) {
      headers.set("content-type", "application/json")
    }

    const res = await this.#http.fetch(`${this.#baseUrl}${path}`, {
      ...init,
      headers,
      credentials: this.#credentials,
    })

    if (!res.ok) {
      throw new ApiHttpError(res.status, await errorMessage(res, path))
    }

    return parseBody<T>(res)
  }
}

const browserTransport = new ApiHttpTransport({ baseUrl: "" })

/** Same-origin browser fetch with JSON error bodies and cookie credentials. */
export function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  return browserTransport.request<T>(path, init)
}
