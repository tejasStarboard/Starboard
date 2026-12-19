import { useQuery } from "@tanstack/react-query"

import {
  listAuditEvents,
  listAuditFilters,
  type AuditListFilters,
} from "./api"

export const auditKeys = {
  all: ["audit"] as const,
  filters: () => [...auditKeys.all, "filters"] as const,
  events: (filters: AuditListFilters) =>
    [...auditKeys.all, "events", filters] as const,
}

export function useAuditFilters() {
  return useQuery({
    queryKey: auditKeys.filters(),
    queryFn: listAuditFilters,
  })
}

export function useAuditEvents(filters: AuditListFilters) {
  return useQuery({
    queryKey: auditKeys.events(filters),
    queryFn: () => listAuditEvents(filters),
  })
}
