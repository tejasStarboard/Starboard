import { eq, inArray, sql } from "drizzle-orm"

import type { Db } from "../adapters/drizzle"
import { permissionGroups, rolePermissionGroups, roles } from "../auth-schema"

/** Bump a single role's permissionsVersion (call after attach/detach groups). */
export async function bumpRolePermissionsVersion(
  db: Db,
  roleId: string
): Promise<void> {
  await db
    .update(roles)
    .set({ permissionsVersion: sql`${roles.permissionsVersion} + 1` })
    .where(eq(roles.id, roleId))
}

/** Bump every role linked to a permission group (call after editing group.permissions). */
export async function bumpRolesLinkedToPermissionGroup(
  db: Db,
  permissionGroupId: string
): Promise<void> {
  const linked = await db
    .select({ roleId: rolePermissionGroups.roleId })
    .from(rolePermissionGroups)
    .where(eq(rolePermissionGroups.permissionGroupId, permissionGroupId))

  const roleIds = [...new Set(linked.map((row) => row.roleId))]
  if (roleIds.length === 0) return

  await db
    .update(roles)
    .set({ permissionsVersion: sql`${roles.permissionsVersion} + 1` })
    .where(inArray(roles.id, roleIds))
}

/**
 * Replace a group's permission strings and bump every linked role.
 * Prefer this over raw updates so clients' ETags invalidate.
 */
export async function updatePermissionGroupPermissions(
  db: Db,
  permissionGroupId: string,
  permissions: string[]
): Promise<void> {
  await db
    .update(permissionGroups)
    .set({ permissions })
    .where(eq(permissionGroups.id, permissionGroupId))
  await bumpRolesLinkedToPermissionGroup(db, permissionGroupId)
}
