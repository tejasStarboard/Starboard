import { defineAuditedEvent } from "@workspace/audit"

export const AuditSearchQuery = defineAuditedEvent({
  action: "search.search",
  resource: "search",
})

export const AuditSearchIndex = defineAuditedEvent({
  action: "search.indexDocument",
  resource: "search",
})
