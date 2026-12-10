import { defineAuditedEvent } from "@workspace/audit"

export const AuditVaultGet = defineAuditedEvent({
  action: "vault.get",
  resource: "vault",
})

export const AuditVaultSet = defineAuditedEvent({
  action: "vault.set",
  resource: "vault",
})

export const AuditVaultDelete = defineAuditedEvent({
  action: "vault.delete",
  resource: "vault",
})
