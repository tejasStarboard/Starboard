import { useQuery } from "@tanstack/react-query"
import {
  readFreightAccountDetails,
  vendorMatchesLane,
  type FreightCapabilityService,
  type LaneEndpoint,
} from "@workspace/crm"

import { listAccounts } from "@/lib/crm-api"
import { crmKeys } from "@/lib/crm-query-keys"
import { resolveLaneEndpoint } from "@/lib/geodata-api"

export function useVendorOptions(input: {
  enabled?: boolean
  service?: FreightCapabilityService | null
  mode?: string | null
  origin?: string | null
  destination?: string | null
  selectedId?: string | null
}) {
  const vendors = useQuery({
    queryKey: crmKeys.list("account", { role: "vendor" }),
    queryFn: () => listAccounts({ role: "vendor" }),
    enabled: input.enabled ?? true,
  })
  const lane = useQuery({
    queryKey: [
      "crm-lane-endpoints",
      input.origin ?? "",
      input.destination ?? "",
    ],
    queryFn: async () => ({
      origin: await resolveLaneEndpoint(input.origin),
      destination: await resolveLaneEndpoint(input.destination),
    }),
    enabled:
      (input.enabled ?? true) &&
      Boolean(input.service && (input.origin || input.destination)),
  })

  const origin = lane.data?.origin ?? fallbackEndpoint(input.origin)
  const destination =
    lane.data?.destination ?? fallbackEndpoint(input.destination)

  const matched = (vendors.data ?? []).filter((account) => {
    if (!input.service) return true
    return vendorMatchesLane(account.details, {
      service: input.service,
      mode: input.mode,
      origin,
      destination,
    })
  })
  const selected = (vendors.data ?? []).find(
    (account) => account.id === input.selectedId
  )
  const accounts =
    selected && !matched.some((account) => account.id === selected.id)
      ? [selected, ...matched]
      : matched
  const options = accounts.map((account) => ({
    value: account.id,
    label: account.name,
    roles: readFreightAccountDetails(account.details).roles,
  }))

  return { options, loading: vendors.isLoading || lane.isFetching }
}

function fallbackEndpoint(value: string | null | undefined): LaneEndpoint {
  const raw = value?.trim() ?? ""
  return {
    value: raw,
    code: raw || null,
    name: raw || null,
    countryCode: null,
  }
}
