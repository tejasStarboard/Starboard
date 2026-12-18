/** Gateway admin APIs that share SPA path prefixes (e.g. /admin) go under /api/v1. */
const API_V1_PREFIX = "/api/v1"

function resolveAdminPath(path: string): string {
  if (path.startsWith("/api/")) return path
  if (path.startsWith("/admin/") || path === "/admin") {
    return `${API_V1_PREFIX}${path}`
  }
  return path
}

async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: string; message?: string }
    if (body.message) return body.message
    if (body.error) return body.error
  } catch {
    // ignore
  }
  return res.statusText || `HTTP ${res.status}`
}

export async function adminFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(resolveAdminPath(path), {
    credentials: "include",
    ...init,
    headers: {
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...(init?.headers instanceof Headers
        ? Object.fromEntries(init.headers.entries())
        : Array.isArray(init?.headers)
          ? Object.fromEntries(init.headers)
          : (init?.headers ?? {})),
    },
  })
  if (!res.ok) throw new Error(await readError(res))
  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

export type OrgSummary = {
  id: string
  name: string
  slug: string
  createdAt?: string
  memberCount?: number
  plan?: string
}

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
