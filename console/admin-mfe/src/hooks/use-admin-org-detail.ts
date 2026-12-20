import { useQueries } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/admin-query-keys"
import {
  adminFetch,
  type InviteRow,
  type MemberRow,
  type OrgDetail,
} from "@/lib/admin-api"
import type { BillingEntitlements } from "@/hooks/use-admin-billing"

export function useAdminOrgDetail(orgId: string) {
  const results = useQueries({
    queries: [
      {
        queryKey: adminKeys.org(orgId),
        queryFn: () => adminFetch<OrgDetail>(`/admin/orgs/${orgId}`),
      },
      {
        queryKey: adminKeys.orgMembers(orgId),
        queryFn: async () => {
          const data = await adminFetch<{ items: MemberRow[] }>(
            `/admin/orgs/${orgId}/members`
          )
          return data.items ?? []
        },
      },
      {
        queryKey: adminKeys.orgInvites(orgId),
        queryFn: async () => {
          const data = await adminFetch<{ items: InviteRow[] }>(
            `/orgs/${orgId}/invites`
          )
          return data.items ?? []
        },
      },
      {
        queryKey: adminKeys.billing(orgId),
        queryFn: () =>
          adminFetch<BillingEntitlements>(
            `/admin/billing/entitlements?orgId=${encodeURIComponent(orgId)}`
          ).catch(() => null),
      },
    ],
  })

  return {
    org: (results[0].data as OrgDetail | undefined) ?? null,
    members: (results[1].data as MemberRow[] | undefined) ?? [],
    invites: (results[2].data as InviteRow[] | undefined) ?? [],
    entitlements:
      (results[3].data as BillingEntitlements | null | undefined) ?? null,
    error: results[0].error ?? results[1].error ?? results[2].error,
    loading: results[0].isPending,
    refetchInvites: () => results[2].refetch(),
  }
}
