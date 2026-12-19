import { useQuery } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/admin-query-keys"
import { adminFetch } from "@/lib/admin-api"

export function useAdminHealth() {
  return useQuery({
    queryKey: adminKeys.health(),
    queryFn: () => adminFetch<unknown>("/admin/health"),
  })
}
