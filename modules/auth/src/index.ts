export type { ActiveMembership, AuthPort, Session } from "./port"
export { AuthToken } from "./port"
export {
  BetterAuthAdapter,
  type BetterAuthAdapterOptions,
} from "./adapters/better-auth"
export { AuthModule, type AuthModuleConfig } from "./provider"
export {
  AuditAuthGetSession,
  AuditAuthHandler,
  AuditOpsImpersonateStart,
  AuditOpsImpersonateStop,
  AuditOpsOrgSwitch,
  AuditOpsSignIn,
  AuditOpsSignOut,
} from "./audit-events"
export {
  MEMBER_ID_HEADER,
  ORG_ID_HEADER,
  SUPERADMIN_HEADER,
  USER_EMAIL_HEADER,
  USER_ID_HEADER,
  USER_NAME_HEADER,
  applyMembershipHeaders,
  applySessionHeaders,
  applyUserHeaders,
  isSuperAdminRequest,
  parseMembershipFromHeaders,
  parseUserFromHeaders,
  type RequestMembership,
  type RequestUser,
} from "./http/user-headers"
export { hasPermission } from "./http/has-permission"
export type {
  ListPermissionsInput,
  PermissionCheckInput,
  PermissionChecker,
  PermissionsSnapshot,
} from "./rbac/permission-checker"
export {
  parsePermissionsEtag,
  permissionsEtag,
} from "./rbac/permission-checker"
export { createDrizzlePermissionChecker } from "./rbac/drizzle-permission-checker"
export {
  AuthWithOpsPort,
  type OpsAuthConfig,
} from "./ops/auth-with-ops"
export {
  OPS_COOKIE_NAME,
  buildOpsSetCookie,
  createOpsPayload,
  credentialsMatch,
  readOpsCookie,
  sealOpsPayload,
  unsealOpsPayload,
  type OpsCookiePayload,
} from "./ops/cookie"
export { OPS_USER_ID, opsPayloadToSession } from "./ops/session"
