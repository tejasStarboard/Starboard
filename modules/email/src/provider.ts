import type { Container, ModuleProvider } from "@workspace/module-kit"

import { MemoryEmailAdapter } from "./adapters/memory"
import { ResendEmailAdapter, type ResendEmailOptions } from "./adapters/resend"
import { EmailToken, type EmailPort } from "./port"

export type EmailModuleConfig =
  | { provider: "memory" }
  | ({ provider: "resend" } & ResendEmailOptions)

export class EmailModule implements ModuleProvider {
  constructor(private readonly config: EmailModuleConfig) {}

  create(): EmailPort {
    if (this.config.provider === "resend") {
      return new ResendEmailAdapter({
        apiKey: this.config.apiKey,
        from: this.config.from,
        http: this.config.http,
      })
    }
    return new MemoryEmailAdapter()
  }

  register(container: Container): void {
    container.bind(EmailToken, this.create())
  }
}
