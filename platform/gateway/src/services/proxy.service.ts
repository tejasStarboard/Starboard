export type ProxyRequest = {
  method: string
  headers: Headers
  body?: ReadableStream<Uint8Array> | null
  targetUrl: string
}

/** Outbound HTTP proxy used for auth / flags / domain services. */
export class ProxyService {
  forward(request: ProxyRequest): Promise<Response> {
    const isBodyless = request.method === "GET" || request.method === "HEAD"

    return fetch(request.targetUrl, {
      method: request.method,
      headers: request.headers,
      body: isBodyless ? undefined : (request.body ?? undefined),
      // @ts-expect-error bun duplex
      duplex: "half",
    })
  }
}
