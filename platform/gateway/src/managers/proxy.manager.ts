import type { ProxyService } from "../services/proxy.service"

export class ProxyManager {
  constructor(private readonly proxyService: ProxyService) {}

  proxyTo(
    baseUrl: string,
    incoming: {
      method: string
      headers: Headers
      body?: ReadableStream<Uint8Array> | null
      url: string
      stripPrefix?: string
    }
  ): Promise<Response> {
    const url = new URL(incoming.url)
    const path = incoming.stripPrefix
      ? url.pathname.slice(incoming.stripPrefix.length) || "/"
      : url.pathname
    const targetUrl = `${baseUrl.replace(/\/$/, "")}${path}${url.search}`

    return this.proxyService.forward({
      method: incoming.method,
      headers: incoming.headers,
      body: incoming.body,
      targetUrl,
    })
  }
}
