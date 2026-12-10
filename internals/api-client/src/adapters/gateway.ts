import { ApiHttpTransport, type ApiRequestOptions } from "../http"
import type {
  ApiClientPort,
  ChatMessage,
  ChatResponse,
  HealthResponse,
} from "../port"

export type GatewayApiClientOptions = ApiRequestOptions

/** Default gateway-backed SDK implementation. */
export class GatewayApiClient implements ApiClientPort {
  readonly #transport: ApiHttpTransport

  constructor(options: GatewayApiClientOptions) {
    this.#transport = new ApiHttpTransport(options)
  }

  health(): Promise<HealthResponse> {
    return this.#transport.request<HealthResponse>("/health")
  }

  chat(messages: ChatMessage[]): Promise<ChatResponse> {
    return this.#transport.request<ChatResponse>("/ai/chat", {
      method: "POST",
      body: JSON.stringify({ messages }),
    })
  }
}
