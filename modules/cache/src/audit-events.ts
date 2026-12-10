import { defineAuditedEvent } from "@workspace/audit"

export const AuditCacheSet = defineAuditedEvent({
  action: "cache.set",
  resource: "cache",
})

export const AuditCacheDel = defineAuditedEvent({
  action: "cache.del",
  resource: "cache",
})
