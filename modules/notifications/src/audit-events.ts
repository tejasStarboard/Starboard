import { defineAuditedEvent } from "@workspace/audit"

export const AuditNotificationsNotify = defineAuditedEvent({
  action: "notifications.notify",
  resource: "notifications",
})
