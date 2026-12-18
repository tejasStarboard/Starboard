import type { Container, ModuleProvider } from "@workspace/module-kit"

import { HttpWebhooksAdapter, type HttpWebhooksOptions } from "./adapters/http"
import { MemoryWebhooksAdapter } from "./adapters/memory"
import { WebhooksToken, type WebhooksPort } from "./port"

export type WebhooksModuleConfig =
  | { provider: "memory" }
  | ({ provider: "http" } & HttpWebhooksOptions)

export class WebhooksModule implements ModuleProvider {
  constructor(private readonly config: WebhooksModuleConfig) {}

  create(): WebhooksPort {
    if (this.config.provider === "http") {
      return new HttpWebhooksAdapter({
        http: this.config.http,
        maxAttempts: this.config.maxAttempts,
      })
    }
    return new MemoryWebhooksAdapter()
  }

  register(container: Container): void {
    container.bind(WebhooksToken, this.create())
  }
}
