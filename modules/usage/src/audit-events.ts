import { defineAuditedEvent } from "@workspace/audit"

export const AuditUsageRecord = defineAuditedEvent({
  action: "usage.record",
  resource: "usage",
})

export const AuditUsageSum = defineAuditedEvent({
  action: "usage.sum",
  resource: "usage",
})
