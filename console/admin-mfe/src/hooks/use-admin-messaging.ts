import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { adminKeys } from "@/hooks/admin-query-keys"
import { adminFetch } from "@/lib/admin-api"

export type MessagingBanner = { message: string; enabled: boolean }
export type Announcement = {
  id: string
  title: string
  body: string
  publishedAt: string | null
}

export function useMessagingBanner() {
  return useQuery({
    queryKey: adminKeys.banner(),
    queryFn: () => adminFetch<MessagingBanner>("/admin/messaging/banner"),
  })
}

export function useAnnouncements() {
  return useQuery({
    queryKey: adminKeys.announcements(),
    queryFn: async () => {
      const data = await adminFetch<{ items: Announcement[] }>(
        "/admin/messaging/announcements"
      )
      return data.items ?? []
    },
  })
}

export function useSaveBanner() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (banner: MessagingBanner) =>
      adminFetch("/admin/messaging/banner", {
        method: "PUT",
        body: JSON.stringify(banner),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: adminKeys.banner() })
    },
  })
}

export function usePublishAnnouncement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { title: string; body: string }) =>
      adminFetch("/admin/messaging/announcements", {
        method: "POST",
        body: JSON.stringify({
          ...input,
          publishedAt: new Date().toISOString(),
        }),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: adminKeys.announcements(),
      })
    },
  })
}

export function useDeleteAnnouncement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      adminFetch(`/admin/messaging/announcements/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: adminKeys.announcements(),
      })
    },
  })
}
