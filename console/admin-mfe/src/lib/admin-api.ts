import { apiRequest } from "@workspace/api-client"
import type { AdminOrgSummary } from "@workspace/auth/react"

/** Gateway admin APIs that share SPA path prefixes (e.g. /admin) go under /api/v1. */
const API_V1_PREFIX = "/api/v1"

function resolveAdminPath(path: string): string {
  if (path.startsWith("/api/")) return path
  if (path.startsWith("/admin/") || path === "/admin") {
    return `${API_V1_PREFIX}${path}`
  }
  return path
}

export async function adminFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  return apiRequest<T>(resolveAdminPath(path), init)
}

export type OrgSummary = AdminOrgSummary

export type OrgDetail = OrgSummary & {
  legalName: string | null
  website: string | null
  createdAt: string
  updatedAt: string
}

export type MemberRow = {
  memberId: string
  userId: string
  roleId: string
  roleKey: string
  roleName: string
  email: string | null
  name: string | null
}

export type InviteRow = {
  id: string
  email: string
  roleId: string
  expiresAt: string
  acceptedAt: string | null
}
