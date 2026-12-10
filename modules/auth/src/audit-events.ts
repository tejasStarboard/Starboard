import { defineAuditedEvent } from "@workspace/audit"

export const AuditAuthGetSession = defineAuditedEvent({
  action: "auth.get_session",
  resource: "auth",
})

export const AuditAuthHandler = defineAuditedEvent({
  action: "auth.handler",
  resource: "auth",
})

export const AuditOpsSignIn = defineAuditedEvent({
  action: "ops.sign_in",
  resource: "ops",
})

export const AuditOpsSignOut = defineAuditedEvent({
  action: "ops.sign_out",
  resource: "ops",
})

export const AuditOpsOrgSwitch = defineAuditedEvent({
  action: "ops.org.switch",
  resource: "ops",
})

export const AuditOpsImpersonateStart = defineAuditedEvent({
  action: "ops.impersonate.start",
  resource: "ops",
})

export const AuditOpsImpersonateStop = defineAuditedEvent({
  action: "ops.impersonate.stop",
  resource: "ops",
})
