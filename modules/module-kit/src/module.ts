import type { Container } from "./container"

/** Open/closed: new modules extend the system by registering into the container. */
export interface ModuleProvider {
  register(container: Container): void
}

/** Shared HTTP abstraction so adapters do not hard-depend on global fetch. */
export interface HttpClient {
  fetch(input: string | URL, init?: RequestInit): Promise<Response>
}

export class FetchHttpClient implements HttpClient {
  fetch(input: string | URL, init?: RequestInit): Promise<Response> {
    return globalThis.fetch(input, init)
  }
}
