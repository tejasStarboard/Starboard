import type { CarrierId } from "@/carriers/catalog"
import { sendExtensionMessage } from "@/chrome/runtime"
import type { ContainerLoad } from "@/quote/containers"
import { fclRateCarrierIds } from "@/rates/fcl/registry"
import type { FclRateSearchResult } from "@/rates/fcl/types"
import { isFclRateSearchResult } from "@/rates/fcl/types"

export function searchableFclCarrierIds(
  signedInIds: readonly CarrierId[]
): CarrierId[] {
  const adapters = new Set(fclRateCarrierIds())
  return signedInIds.filter((carrierId) => adapters.has(carrierId))
}

export async function searchFclRates(input: {
  carrierId: CarrierId
  originCode: string
  destinationCode: string
  containers: ContainerLoad[]
  weekOffset?: number
  etd: string
  since?: number
}): Promise<FclRateSearchResult> {
  const response = await sendExtensionMessage({
    type: "SEARCH_FCL_RATES",
    carrierId: input.carrierId,
    originCode: input.originCode,
    destinationCode: input.destinationCode,
    containers: input.containers,
    weekOffset: input.weekOffset ?? 0,
    etd: input.etd,
    since: input.since,
  })

  if (!response.ok) {
    throw new Error(response.error)
  }
  if (!("rates" in response) || !isFclRateSearchResult(response.rates)) {
    throw new Error("Could not get rates.")
  }
  return response.rates
}
