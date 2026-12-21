import { useQuery } from "@tanstack/react-query"
import {
  CONTRACT_LANE_PAGE_SIZE,
  pageContractLanes,
  type ContractLaneSort,
  type ContractLaneSortDir,
  type FreightContractRate,
} from "@workspace/contract"
import { useQueryErrorToast } from "@workspace/shell-kit"

import { catalogKeys } from "@/lib/catalog-query-keys"
import { listContractLanes } from "@/lib/catalog-api"

export function useContractLanes({
  contractId,
  localRates,
  dirty,
  pageIndex,
  pageSize = CONTRACT_LANE_PAGE_SIZE,
  sort,
  dir,
}: {
  contractId: string
  localRates: FreightContractRate[]
  dirty: boolean
  pageIndex: number
  pageSize?: number
  sort: ContractLaneSort | null
  dir: ContractLaneSortDir
}) {
  const query = {
    limit: pageSize,
    offset: pageIndex * pageSize,
    sort: sort ?? undefined,
    dir,
  }
  const lanesQuery = useQuery({
    queryKey: catalogKeys.contractLanes(contractId, query),
    queryFn: () => listContractLanes(contractId, query),
  })
  useQueryErrorToast(lanesQuery.error)

  const localPage = pageContractLanes(localRates, query)
  if (dirty || !lanesQuery.data) {
    return {
      items: localPage.items,
      total: localPage.total,
      isLoading: lanesQuery.isLoading && !dirty,
    }
  }

  const localById = new Map(localRates.map((rate) => [rate.id, rate]))
  return {
    items: lanesQuery.data.items.flatMap((rate) => {
      const local = localById.get(rate.id)
      return local ? [local] : []
    }),
    total: lanesQuery.data.total,
    isLoading: lanesQuery.isLoading,
  }
}
