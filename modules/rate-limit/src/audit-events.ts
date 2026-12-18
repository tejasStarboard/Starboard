import { defineAuditedEvent } from "@workspace/audit"

export const AuditRateLimitCheck = defineAuditedEvent({
  action: "rateLimit.check",
  resource: "rateLimit",
})
