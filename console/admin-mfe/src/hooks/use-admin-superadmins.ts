import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/admin-query-keys"
import { adminFetch } from "@/lib/admin-api"

export type SuperadminRow = {
  id: string
  email: string
  name: string | null
  isSuperAdmin: boolean
}

export function useSuperadmins() {
  return useQuery({
    queryKey: adminKeys.superadmins(),
    queryFn: async () => {
      const data = await adminFetch<{ items: SuperadminRow[] }>(
        "/admin/superadmins"
      )
      return data.items ?? []
    },
  })
}

export function useGrantSuperadmin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (email: string) =>
      adminFetch("/admin/superadmins/grant", {
        method: "POST",
        body: JSON.stringify({ email }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminKeys.superadmins() })
    },
  })
}

export function useRevokeSuperadmin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (userId: string) =>
      adminFetch("/admin/superadmins/revoke", {
        method: "POST",
        body: JSON.stringify({ userId }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminKeys.superadmins() })
    },
  })
}
