import { defineAuditedEvent } from "@workspace/audit"

export const AuditFlagEvaluate = defineAuditedEvent({
  action: "feature_flags.evaluate",
  resource: "feature-flags",
})

export const AuditFlagUpsert = defineAuditedEvent({
  action: "feature_flags.upsert",
  resource: "feature-flags",
})

export const AuditFlagDelete = defineAuditedEvent({
  action: "feature_flags.delete",
  resource: "feature-flags",
})
