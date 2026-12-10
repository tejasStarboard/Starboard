import * as schema from "./auth-schema"

export type { Db, DbFactory } from "./port"
export { DbToken } from "./port"
export { DrizzleDbAdapter, createDrizzleDb } from "./adapters/drizzle"
export { DbModule, type DbModuleConfig } from "./provider"
export {
  bumpRolePermissionsVersion,
  bumpRolesLinkedToPermissionGroup,
  updatePermissionGroupPermissions,
} from "./rbac/permissions-version"
export { schema }
export * from "./auth-schema"
