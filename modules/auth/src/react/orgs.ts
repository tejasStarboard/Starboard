import { useQuery } from "@tanstack/react-query"
import { apiRequest } from "@workspace/api-client"

export type OrgMembership = {
  id: string
  name: string
  slug: string
  memberId: string
}

export type AdminOrgSummary = {
  id: string
  name: string
  slug: string
  createdAt?: string
  memberCount?: number
  plan?: string
}

export const orgKeys = {
  memberships: ["auth", "orgs"] as const,
  admin: ["auth", "admin-orgs"] as const,
}

export async function listOrgs(): Promise<OrgMembership[]> {
  const data = await apiRequest<{ items: OrgMembership[] }>("/orgs")
  return data.items ?? []
}

export async function listAdminOrgs(): Promise<AdminOrgSummary[]> {
  const data = await apiRequest<{ items: AdminOrgSummary[] }>(
    "/api/v1/admin/orgs"
  )
  return data.items ?? []
}

export function useOrgs(enabled = true) {
  return useQuery({
    queryKey: orgKeys.memberships,
    queryFn: listOrgs,
    enabled,
  })
}

export function useAdminOrgs(enabled = true) {
  return useQuery({
    queryKey: orgKeys.admin,
    queryFn: listAdminOrgs,
    enabled,
  })
}
