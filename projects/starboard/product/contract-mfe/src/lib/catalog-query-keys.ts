export type ContractListFilters = {
  q: string
  mode: string
  status: string
  carrier: string
}

export type RateSearchFilters = {
  q: string
  origin: string
  destination: string
  modes: string[]
  carriers: string[]
  equipment: string[]
}

export const catalogKeys = {
  all: ["catalog"] as const,
  contracts: () => [...catalogKeys.all, "contracts"] as const,
  contractList: (filters: ContractListFilters) =>
    [...catalogKeys.contracts(), "list", filters] as const,
  contract: (contractId: string) =>
    [...catalogKeys.contracts(), "detail", contractId] as const,
  contractLanes: (
    contractId: string,
    query: {
      limit: number
      offset: number
      sort?: string
      dir?: string
    }
  ) => [...catalogKeys.contract(contractId), "lanes", query] as const,
  rates: () => [...catalogKeys.all, "rates"] as const,
  rateSearch: (filters: RateSearchFilters) =>
    [...catalogKeys.rates(), "search", filters] as const,
}
