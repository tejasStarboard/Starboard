import { defineAuditedEvent } from "@workspace/audit"

export const AuditAnalyticsTrack = defineAuditedEvent({
  action: "analytics.track",
  resource: "analytics",
})

export const AuditAnalyticsIdentify = defineAuditedEvent({
  action: "analytics.identify",
  resource: "analytics",
})
