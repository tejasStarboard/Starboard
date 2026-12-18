import { defineAuditedEvent } from "@workspace/audit"

export const AuditJobsEnqueue = defineAuditedEvent({
  action: "jobs.enqueue",
  resource: "jobs",
})

export const AuditJobsStatus = defineAuditedEvent({
  action: "jobs.getStatus",
  resource: "jobs",
})
