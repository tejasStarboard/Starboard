export type PermissionCheckInput = {
  userId: string
  organizationId: string
  /** Optional hint; still verified against DB. */
  memberId?: string | null
  permission: string
}

export type ListPermissionsInput = {
  userId: string
  organizationId: string
  memberId?: string | null
}

/** Flattened grants + role version for client ETag / server cache. */
export type PermissionsSnapshot = {
  permissions: string[]
  /** Role id — included in ETag so role switches invalidate even at version 1. */
  roleId: string
  /** `roles.permissions_version` for the member's role. */
  version: number
}

/** Adapter-agnostic RBAC lookup (backed by app tables, not the auth provider). */
export interface PermissionChecker {
  hasPermission(input: PermissionCheckInput): Promise<boolean>
  listPermissions(input: ListPermissionsInput): Promise<string[]>
  getPermissionsSnapshot(
    input: ListPermissionsInput
  ): Promise<PermissionsSnapshot | null>
  /** Cheap version probe for If-None-Match (no permission array join). */
  getPermissionsEtag(input: ListPermissionsInput): Promise<string | null>
}

/** Stable ETag for a role permissions snapshot. */
export function permissionsEtag(roleId: string, version: number): string {
  return `"${roleId}:${version}"`
}

export function parsePermissionsEtag(
  header: string | null | undefined
): string | null {
  if (!header) return null
  const raw = header.trim()
  if (!raw) return null
  // Clients may send a single etag or a list; take the first token.
  const first = raw.split(",")[0]?.trim()
  if (!first) return null
  return first
}
