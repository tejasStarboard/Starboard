import { defineAuditedEvent } from "@workspace/audit"

export const AuditWebhooksDeliver = defineAuditedEvent({
  action: "webhooks.deliver",
  resource: "webhooks",
})
