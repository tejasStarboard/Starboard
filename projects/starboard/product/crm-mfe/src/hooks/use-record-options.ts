import { useQuery } from "@tanstack/react-query"

import {
  listAccounts,
  listCampaigns,
  listCases,
  listContacts,
  listLeads,
  listOpportunities,
  listRateRequests,
} from "@/lib/crm-api"
import { crmKeys } from "@/lib/crm-query-keys"

export function useRecordOptions(kind: string, enabled = true) {
  return useQuery({
    queryKey: crmKeys.list(kind, { picker: "1" }),
    queryFn: async () => {
      if (kind === "account") {
        return (await listAccounts()).map((item) => ({
          value: item.id,
          label: item.name,
        }))
      }
      if (kind === "contact") {
        return (await listContacts()).map((item) => ({
          value: item.id,
          label: item.name,
        }))
      }
      if (kind === "lead") {
        return (await listLeads()).map((item) => ({
          value: item.id,
          label: item.name,
        }))
      }
      if (kind === "opportunity") {
        return (await listOpportunities()).map((item) => ({
          value: item.id,
          label: item.name,
        }))
      }
      if (kind === "case") {
        return (await listCases()).map((item) => ({
          value: item.id,
          label: item.subject,
        }))
      }
      if (kind === "campaign") {
        return (await listCampaigns()).map((item) => ({
          value: item.id,
          label: item.name,
        }))
      }
      return (await listRateRequests()).map((item) => ({
        value: item.id,
        label: item.name,
      }))
    },
    enabled,
  })
}
