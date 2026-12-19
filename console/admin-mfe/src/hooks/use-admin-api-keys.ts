import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/admin-query-keys"
import { adminFetch } from "@/lib/admin-api"

export type ApiKeyRow = {
  id: string
  prefix: string
  tenantId: string
  name: string
  createdAt: string
  revokedAt: string | null
}

export function useAdminApiKeys(orgId: string | null) {
  return useQuery({
    queryKey: adminKeys.apiKeys(orgId),
    enabled: Boolean(orgId),
    queryFn: async () => {
      const data = await adminFetch<{ items: ApiKeyRow[] }>(
        `/admin/api-keys?tenantId=${encodeURIComponent(orgId ?? "")}`
      )
      return data.items ?? []
    },
  })
}

export function useCreateApiKey(orgId: string | null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (name: string) =>
      adminFetch<ApiKeyRow & { key: string }>("/admin/api-keys", {
        method: "POST",
        body: JSON.stringify({ tenantId: orgId, name }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: adminKeys.apiKeys(orgId),
      })
    },
  })
}

export function useRevokeApiKey(orgId: string | null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      adminFetch(`/admin/api-keys/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: adminKeys.apiKeys(orgId),
      })
    },
  })
}
