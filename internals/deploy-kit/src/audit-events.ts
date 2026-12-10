import { defineAuditedEvent } from "@workspace/audit"

export const AuditDeployPlan = defineAuditedEvent({
  action: "deploy.plan",
  resource: "deploy",
})

export const AuditDeployApply = defineAuditedEvent({
  action: "deploy.apply",
  resource: "deploy",
})
