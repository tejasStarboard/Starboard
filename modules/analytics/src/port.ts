import { InjectionToken, type AttributeMap } from "@workspace/module-kit"

export interface AnalyticsPort {
  track(
    event: string,
    properties?: AttributeMap,
    distinctId?: string
  ): Promise<void>
  identify(distinctId: string, traits?: AttributeMap): Promise<void>
}

export const AnalyticsToken = new InjectionToken<AnalyticsPort>("AnalyticsPort")
