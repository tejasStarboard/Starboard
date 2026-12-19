import { useQuery } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/admin-query-keys"
import { adminFetch } from "@/lib/admin-api"

export type BillingEntitlements = {
  plan: string
  seats?: number
}

export function useBillingEntitlements(orgId: string | null) {
  return useQuery({
    queryKey: adminKeys.billing(orgId),
    enabled: Boolean(orgId),
    queryFn: () =>
      adminFetch<BillingEntitlements>(
        `/admin/billing/entitlements?orgId=${encodeURIComponent(orgId ?? "")}`
      ),
  })
}
