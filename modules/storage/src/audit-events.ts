import { defineAuditedEvent } from "@workspace/audit"

export const AuditStoragePut = defineAuditedEvent({
  action: "storage.put",
  resource: "storage",
})

export const AuditStorageDelete = defineAuditedEvent({
  action: "storage.delete",
  resource: "storage",
})
