import type { AttributeMap } from "@workspace/module-kit"

import type { AnalyticsPort } from "../port"

export class NoopAnalyticsAdapter implements AnalyticsPort {
  async track(event: string, properties?: AttributeMap): Promise<void> {
    console.info("[analytics]", event, properties)
  }

  async identify(distinctId: string, traits?: AttributeMap): Promise<void> {
    console.info("[analytics] identify", distinctId, traits)
  }
}
