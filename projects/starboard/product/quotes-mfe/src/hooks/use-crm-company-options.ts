import { useQuery } from "@tanstack/react-query"
import {
  carrierServesMode,
  vendorMatchesLane,
  type FreightCapabilityService,
  type LaneEndpoint,
} from "@workspace/crm"

import { listCrmAccounts } from "@/lib/crm-accounts-api"
import { resolveLaneEndpoint } from "@/lib/geodata-api"

export function useCrmCarrierOptions(input: {
  enabled?: boolean
  mode?: string | null
}) {
  const carriers = useQuery({
    queryKey: ["crm", "accounts", "carrier"],
    queryFn: () => listCrmAccounts({ role: "carrier" }),
    enabled: input.enabled ?? true,
  })
  const options = (carriers.data ?? [])
    .filter((account) => carrierServesMode(account.details, input.mode ?? null))
    .map((account) => ({ value: account.name, label: account.name }))
  return { options, loading: carriers.isLoading }
}

export function useVendorOptions(input: {
  enabled?: boolean
  service?: FreightCapabilityService | null
  mode?: string | null
  origin?: string | null
  destination?: string | null
}) {
  const vendors = useQuery({
    queryKey: ["crm", "accounts", "vendor"],
    queryFn: () => listCrmAccounts({ role: "vendor" }),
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

  const options = (vendors.data ?? [])
    .filter((account) => {
      if (!input.service) return true
      return vendorMatchesLane(account.details, {
        service: input.service,
        mode: input.mode,
        origin,
        destination,
      })
    })
    .map((account) => ({
      value: account.id,
      label: account.name,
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

export function currencyOptions(codes: readonly string[], current: string) {
  const list = codes.some(
    (code) => code.toLowerCase() === current.trim().toLowerCase()
  )
    ? [...codes]
    : current.trim()
      ? [current.trim(), ...codes]
      : [...codes]
  return list.map((code) => ({ value: code, label: code }))
}
