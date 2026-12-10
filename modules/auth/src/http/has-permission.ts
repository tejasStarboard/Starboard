import type { MiddlewareHandler } from "hono"

import type { PermissionChecker } from "../rbac/permission-checker"
import {
  ORG_ID_HEADER,
  MEMBER_ID_HEADER,
  SUPERADMIN_HEADER,
  USER_ID_HEADER,
} from "./user-headers"

/**
 * Hono middleware: require a permission string for the active org membership.
 * Returns 401 when identity/org is missing or the member lacks the permission.
 * Superadmin marker bypasses the check.
 */
export function hasPermission(
  checker: PermissionChecker,
  permission: string
): MiddlewareHandler {
  return async (c, next) => {
    if (c.req.header(SUPERADMIN_HEADER) === "1") {
      await next()
      return
    }

    const userId = c.req.header(USER_ID_HEADER)
    const organizationId = c.req.header(ORG_ID_HEADER)
    const memberId = c.req.header(MEMBER_ID_HEADER)

    if (!userId || !organizationId) {
      return c.json({ error: "unauthorized" }, 401)
    }

    const allowed = await checker.hasPermission({
      userId,
      organizationId,
      memberId,
      permission,
    })

    if (!allowed) {
      return c.json({ error: "unauthorized" }, 401)
    }

    await next()
  }
}
