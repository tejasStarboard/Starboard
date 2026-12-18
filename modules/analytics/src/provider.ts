import type { Container, ModuleProvider } from "@workspace/module-kit"

import { MixpanelAnalyticsAdapter } from "./adapters/mixpanel"
import { NoopAnalyticsAdapter } from "./adapters/noop"
import { AnalyticsToken, type AnalyticsPort } from "./port"

export type AnalyticsModuleConfig =
  | { provider: "noop" }
  | { provider: "mixpanel"; token: string }

export class AnalyticsModule implements ModuleProvider {
  constructor(private readonly config: AnalyticsModuleConfig) {}

  create(): AnalyticsPort {
    if (this.config.provider === "mixpanel") {
      return new MixpanelAnalyticsAdapter({ token: this.config.token })
    }
    return new NoopAnalyticsAdapter()
  }

  register(container: Container): void {
    container.bind(AnalyticsToken, this.create())
  }
}
