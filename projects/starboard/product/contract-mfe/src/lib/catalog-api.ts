import { apiRequest } from "@workspace/api-client"
import type {
  CatalogItemRecord,
  ContractLaneListQuery,
  ContractLanePage,
  FlattenedRateRow,
  FreightRateContractDetails,
} from "@workspace/contract"

export type ContractWrite = {
  name?: string
  status?: string
  validFrom?: string | null
  validTo?: string | null
  isActive?: boolean
  details?: FreightRateContractDetails
}

function queryString(params: Record<string, string | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value?.trim()) search.set(key, value.trim())
  }
  const encoded = search.toString()
  return encoded ? `?${encoded}` : ""
}

function joinFilter(values?: string[]) {
  return values?.length ? values.join(",") : undefined
}

export async function listContracts(filters: {
  q?: string
  status?: string
  mode?: string
  carrier?: string
}): Promise<CatalogItemRecord[]> {
  const body = await apiRequest<{ items: CatalogItemRecord[] }>(
    `/api/v1/contracts/contracts${queryString(filters)}`
  )
  return body.items
}

export async function getContract(id: string): Promise<CatalogItemRecord> {
  return apiRequest<CatalogItemRecord>(`/api/v1/contracts/contracts/${id}`)
}

export async function listContractLanes(
  id: string,
  query: ContractLaneListQuery
): Promise<ContractLanePage> {
  const search = new URLSearchParams()
  search.set("limit", String(query.limit))
  search.set("offset", String(query.offset))
  if (query.sort) search.set("sort", query.sort)
  if (query.dir) search.set("dir", query.dir)
  return apiRequest<ContractLanePage>(
    `/api/v1/contracts/contracts/${id}/lanes?${search.toString()}`
  )
}

export async function createContract(
  input: ContractWrite = {}
): Promise<CatalogItemRecord> {
  return apiRequest<CatalogItemRecord>("/api/v1/contracts/contracts", {
    method: "POST",
    body: JSON.stringify(input),
  })
}

export async function updateContract(
  id: string,
  input: ContractWrite
): Promise<CatalogItemRecord> {
  return apiRequest<CatalogItemRecord>(`/api/v1/contracts/contracts/${id}`, {
    method: "PUT",
    body: JSON.stringify(input),
  })
}

export async function deleteContract(id: string): Promise<void> {
  await apiRequest<{ ok: boolean }>(`/api/v1/contracts/contracts/${id}`, {
    method: "DELETE",
  })
}

export async function listRates(filters: {
  q?: string
  origin?: string
  destination?: string
  modes?: string[]
  carriers?: string[]
  equipment?: string[]
}): Promise<FlattenedRateRow[]> {
  const body = await apiRequest<{ items: FlattenedRateRow[] }>(
    `/api/v1/contracts/rates${queryString({
      q: filters.q,
      origin: filters.origin,
      destination: filters.destination,
      mode: joinFilter(filters.modes),
      carrier: joinFilter(filters.carriers),
      equipment: joinFilter(filters.equipment),
    })}`
  )
  return body.items
}
