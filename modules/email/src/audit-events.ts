import { defineAuditedEvent } from "@workspace/audit"

export const AuditEmailSend = defineAuditedEvent({
  action: "email.send",
  resource: "email",
})
