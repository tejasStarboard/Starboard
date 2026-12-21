import { useQuery } from "@tanstack/react-query"
import { carrierServesMode } from "@workspace/crm"

import { listCrmAccounts } from "@/lib/crm-accounts-api"

export function useCrmCarrierOptions(mode?: string | null) {
  const carriers = useQuery({
    queryKey: ["crm", "accounts", "carrier"],
    queryFn: () => listCrmAccounts({ role: "carrier" }),
  })
  const options = (carriers.data ?? [])
    .filter((account) => carrierServesMode(account.details, mode ?? null))
    .map((account) => ({ value: account.name, label: account.name }))
  return { options, loading: carriers.isLoading }
}

export function useCrmVendorOptions() {
  const vendors = useQuery({
    queryKey: ["crm", "accounts", "vendor"],
    queryFn: () => listCrmAccounts({ role: "vendor" }),
  })
  const options = (vendors.data ?? []).map((account) => ({
    value: account.name,
    label: account.name,
  }))
  return { options, loading: vendors.isLoading }
}
