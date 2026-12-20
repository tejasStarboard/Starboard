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
  AuditAdminImpersonateStart,
  AuditAdminImpersonateStop,
  AuditAdminOrgSwitch,
  AuditAdminSignIn,
  AuditAdminSignOut,
  AuditAdminSuperadminGrant,
  AuditAdminSuperadminRevoke,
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
  AuthWithSuperadminPort,
  type SuperadminAuthConfig,
} from "./superadmin/auth-with-superadmin"
export {
  LEGACY_SUPERADMIN_COOKIE_NAME,
  SUPERADMIN_COOKIE_NAME,
  buildSuperadminClearCookies,
  buildSuperadminSessionCookies,
  buildSuperadminSetCookie,
  createSuperadminPayload,
  credentialsMatch,
  readSuperadminCookie,
  sealSuperadminPayload,
  unsealSuperadminPayload,
  type SuperadminCookiePayload,
} from "./superadmin/cookie"
export {
  SUPERADMIN_USER_ID,
  superadminPayloadToSession,
} from "./superadmin/session"
