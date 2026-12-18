import { defineAuditedEvent } from "@workspace/audit"

export const AuditAuthGetSession = defineAuditedEvent({
  action: "auth.get_session",
  resource: "auth",
})

export const AuditAuthHandler = defineAuditedEvent({
  action: "auth.handler",
  resource: "auth",
})

export const AuditAdminSignIn = defineAuditedEvent({
  action: "admin.sign_in",
  resource: "admin",
})

export const AuditAdminSignOut = defineAuditedEvent({
  action: "admin.sign_out",
  resource: "admin",
})

export const AuditAdminOrgSwitch = defineAuditedEvent({
  action: "admin.org.switch",
  resource: "admin",
})

export const AuditAdminImpersonateStart = defineAuditedEvent({
  action: "admin.impersonate.start",
  resource: "admin",
})

export const AuditAdminImpersonateStop = defineAuditedEvent({
  action: "admin.impersonate.stop",
  resource: "admin",
})

export const AuditAdminSuperadminGrant = defineAuditedEvent({
  action: "admin.superadmin.grant",
  resource: "admin",
})

export const AuditAdminSuperadminRevoke = defineAuditedEvent({
  action: "admin.superadmin.revoke",
  resource: "admin",
})
