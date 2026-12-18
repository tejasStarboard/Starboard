import type { Container, ModuleProvider } from "@workspace/module-kit"

import { NoopObservabilityAdapter } from "./adapters/noop"
import {
  SentryObservabilityAdapter,
  type SentryObservabilityOptions,
} from "./adapters/sentry"
import { ObservabilityToken, type ObservabilityPort } from "./port"

export type ObservabilityModuleConfig =
  | { provider: "noop" }
  | ({ provider: "sentry" } & SentryObservabilityOptions)

export class ObservabilityModule implements ModuleProvider {
  constructor(private readonly config: ObservabilityModuleConfig) {}

  create(): ObservabilityPort {
    if (this.config.provider === "sentry") {
      return SentryObservabilityAdapter.fromOptions({
        dsn: this.config.dsn,
        environment: this.config.environment,
      })
    }
    return new NoopObservabilityAdapter()
  }

  register(container: Container): void {
    container.bind(ObservabilityToken, this.create())
  }
}
