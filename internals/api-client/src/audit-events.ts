import { defineAuditedEvent } from "@workspace/audit"

export const AuditApiHealth = defineAuditedEvent({
  action: "api_client.health",
  resource: "api-client",
})

export const AuditApiChat = defineAuditedEvent({
  action: "api_client.chat",
  resource: "api-client",
})
