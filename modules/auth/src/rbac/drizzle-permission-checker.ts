import {
  members,
  permissionGroups,
  rolePermissionGroups,
  roles,
  type Db,
} from "@workspace/db"
import { and, eq } from "drizzle-orm"

import {
  permissionsEtag,
  type ListPermissionsInput,
  type PermissionCheckInput,
  type PermissionChecker,
  type PermissionsSnapshot,
} from "./permission-checker"

function unique(values: string[]): string[] {
  return [...new Set(values)]
}

type CacheEntry = {
  etag: string
  roleId: string
  version: number
  permissions: Set<string>
}

/**
 * Process-local snapshot cache keyed by membership identity.
 * Invalidates when roleId:version (ETag) changes — no explicit delete needed.
 */
export function createDrizzlePermissionChecker(db: Db): PermissionChecker {
  const cache = new Map<string, CacheEntry>()

  function cacheKey(input: ListPermissionsInput): string {
    return `${input.organizationId}:${input.userId}:${input.memberId ?? ""}`
  }

  async function readEtag(
    input: ListPermissionsInput
  ): Promise<{ roleId: string; version: number; etag: string } | null> {
    const memberConditions = [
      eq(members.userId, input.userId),
      eq(members.organizationId, input.organizationId),
    ]
    if (input.memberId) {
      memberConditions.push(eq(members.id, input.memberId))
    }

    const [row] = await db
      .select({
        roleId: members.roleId,
        version: roles.permissionsVersion,
      })
      .from(members)
      .innerJoin(roles, eq(roles.id, members.roleId))
      .where(and(...memberConditions))
      .limit(1)

    if (!row) return null
    return {
      roleId: row.roleId,
      version: row.version,
      etag: permissionsEtag(row.roleId, row.version),
    }
  }

  async function loadPermissions(roleId: string): Promise<string[]> {
    const rows = await db
      .select({ permissions: permissionGroups.permissions })
      .from(rolePermissionGroups)
      .innerJoin(
        permissionGroups,
        eq(permissionGroups.id, rolePermissionGroups.permissionGroupId)
      )
      .where(eq(rolePermissionGroups.roleId, roleId))

    return unique(rows.flatMap((row) => row.permissions ?? []))
  }

  async function resolveSnapshot(
    input: ListPermissionsInput
  ): Promise<PermissionsSnapshot | null> {
    const key = cacheKey(input)
    const head = await readEtag(input)
    if (!head) {
      cache.delete(key)
      return null
    }

    const hit = cache.get(key)
    if (hit && hit.etag === head.etag) {
      return {
        permissions: [...hit.permissions],
        roleId: hit.roleId,
        version: hit.version,
      }
    }

    const permissions = await loadPermissions(head.roleId)
    cache.set(key, {
      etag: head.etag,
      roleId: head.roleId,
      version: head.version,
      permissions: new Set(permissions),
    })
    return {
      permissions,
      roleId: head.roleId,
      version: head.version,
    }
  }

  return {
    async getPermissionsEtag(
      input: ListPermissionsInput
    ): Promise<string | null> {
      const head = await readEtag(input)
      return head?.etag ?? null
    },

    async getPermissionsSnapshot(
      input: ListPermissionsInput
    ): Promise<PermissionsSnapshot | null> {
      return resolveSnapshot(input)
    },

    async listPermissions(input: ListPermissionsInput): Promise<string[]> {
      const snapshot = await resolveSnapshot(input)
      return snapshot?.permissions ?? []
    },

    async hasPermission(input: PermissionCheckInput): Promise<boolean> {
      const key = cacheKey(input)
      const head = await readEtag(input)
      if (!head) {
        cache.delete(key)
        return false
      }

      const hit = cache.get(key)
      if (hit && hit.etag === head.etag) {
        return hit.permissions.has(input.permission)
      }

      const permissions = await loadPermissions(head.roleId)
      const set = new Set(permissions)
      cache.set(key, {
        etag: head.etag,
        roleId: head.roleId,
        version: head.version,
        permissions: set,
      })
      return set.has(input.permission)
    },
  }
}
