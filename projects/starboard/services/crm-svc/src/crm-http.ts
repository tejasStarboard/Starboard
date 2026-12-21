import { parseMembershipFromHeaders } from "@workspace/auth"
import type { Context } from "hono"

import { CrmServiceError, type CrmListQuery } from "./services/crm-error"

export function requireOrg(c: Context) {
  const membership = parseMembershipFromHeaders(c.req.raw.headers)
  if (!membership) {
    return { error: c.json({ error: "no_organization" }, 400) } as const
  }
  return { orgId: membership.organizationId } as const
}

export function listQuery(c: Context): CrmListQuery {
  return {
    q: c.req.query("q") ?? undefined,
    status: c.req.query("status") ?? undefined,
    role: c.req.query("role") ?? undefined,
    accountId: c.req.query("accountId") ?? undefined,
    parentKind: c.req.query("parentKind") ?? undefined,
    parentId: c.req.query("parentId") ?? c.req.query("quoteId") ?? undefined,
    includeInactive: c.req.query("includeInactive") === "true",
  }
}

export function handleCrmError(err: unknown) {
  if (err instanceof CrmServiceError) {
    return {
      status: err.code === "not_found" ? 404 : 400,
      body: { error: err.code, message: err.message },
    } as const
  }
  throw err
}
