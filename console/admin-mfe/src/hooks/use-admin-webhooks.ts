import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/admin-query-keys"
import { adminFetch } from "@/lib/admin-api"

export type WebhookEndpoint = {
  id: string
  orgId: string
  url: string
  secret: string
}

export function useWebhookEndpoints(orgId: string | null) {
  return useQuery({
    queryKey: adminKeys.webhooks(),
    enabled: Boolean(orgId),
    queryFn: async () => {
      const data = await adminFetch<{ items: WebhookEndpoint[] }>(
        "/admin/webhooks/endpoints"
      )
      return (data.items ?? []).filter((endpoint) => endpoint.orgId === orgId)
    },
  })
}

export function useCreateWebhookEndpoint(orgId: string | null) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { url: string; secret: string }) =>
      adminFetch("/admin/webhooks/endpoints", {
        method: "POST",
        body: JSON.stringify({ orgId, ...input }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminKeys.webhooks() })
    },
  })
}

export function useDeliverWebhook() {
  return useMutation({
    mutationFn: (input: {
      url: string
      secret: string
      endpointId?: string
    }) =>
      adminFetch<{ id: string; status: string }>("/admin/webhooks/deliver", {
        method: "POST",
        body: JSON.stringify({
          url: input.url,
          event: "admin.test",
          payload: { source: "console" },
          secret: input.secret,
          endpointId: input.endpointId,
        }),
      }),
  })
}
