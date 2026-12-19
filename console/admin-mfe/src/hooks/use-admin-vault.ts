import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/admin-query-keys"
import { adminFetch } from "@/lib/admin-api"

export function useVaultPaths(prefix: string) {
  return useQuery({
    queryKey: adminKeys.vault(prefix),
    queryFn: async () => {
      const q = prefix.trim()
        ? `?prefix=${encodeURIComponent(prefix.trim())}`
        : ""
      const data = await adminFetch<{ paths: string[] }>(`/admin/vault${q}`)
      return data.paths ?? []
    },
  })
}

export function useSetVaultSecret(prefix: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { path: string; value: string }) =>
      adminFetch("/admin/vault", {
        method: "PUT",
        body: JSON.stringify(input),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminKeys.vault(prefix) })
    },
  })
}

export function useDeleteVaultSecret(prefix: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (path: string) =>
      adminFetch(`/admin/vault?path=${encodeURIComponent(path)}`, {
        method: "DELETE",
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminKeys.vault(prefix) })
    },
  })
}

export function useRevealVaultSecret() {
  return useMutation({
    mutationFn: (path: string) =>
      adminFetch<{ path: string; value: string | null }>(
        `/admin/vault/value?path=${encodeURIComponent(path)}`
      ),
  })
}
