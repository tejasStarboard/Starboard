import {
  contractToOffers,
  flattenContractRates,
  isCatalogItemSearchable,
  readFreightRateContractDetails,
  type FlattenedRateRow,
} from "@workspace/contract"
import type { RateOffer } from "@workspace/quotes"

import { mapCatalogItem } from "../catalog-map"
import type { CatalogRateSearchDao } from "../dao/catalog-rate-search.dao"
import type { PackCatalogService } from "./pack-catalog.service"

export type RateListQuery = {
  q?: string
  origin?: string
  destination?: string
  mode?: string
  carrier?: string
  equipment?: string
}

function splitFilter(value?: string) {
  return (
    value
      ?.split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean) ?? []
  )
}

export class RatesService {
  constructor(
    private readonly dao: CatalogRateSearchDao,
    private readonly packs: PackCatalogService
  ) {}

  async listRates(
    orgId: string,
    query: RateListQuery = {}
  ): Promise<FlattenedRateRow[]> {
    const items = await this.searchableItems(orgId)
    const modes = splitFilter(query.mode)
    const carriers = splitFilter(query.carrier)
    const equipment = splitFilter(query.equipment)
    return items.flatMap((item) => {
      const details = readFreightRateContractDetails(item.details)
      return flattenContractRates(item, details).filter((row) => {
        if (modes.length > 0 && !modes.includes(row.mode.toLowerCase())) {
          return false
        }
        if (carriers.length > 0) {
          const hay =
            `${row.carrierName ?? ""} ${row.vendorName ?? ""}`.toLowerCase()
          if (!carriers.some((carrier) => hay.includes(carrier))) return false
        }
        if (
          query.origin &&
          !row.origin.toLowerCase().includes(query.origin.trim().toLowerCase())
        ) {
          return false
        }
        if (
          query.destination &&
          !row.destination
            .toLowerCase()
            .includes(query.destination.trim().toLowerCase())
        ) {
          return false
        }
        if (
          equipment.length > 0 &&
          !equipment.includes(row.equipmentType.toLowerCase())
        ) {
          return false
        }
        if (query.q) {
          const hay =
            `${row.contractName} ${row.carrierName ?? ""} ${row.origin} ${row.destination} ${row.equipmentType} ${row.mode}`.toLowerCase()
          if (!hay.includes(query.q.trim().toLowerCase())) return false
        }
        return true
      })
    })
  }

  async search(
    orgId: string,
    input: { origin?: string | null; destination?: string | null }
  ): Promise<RateOffer[]> {
    const items = await this.searchableItems(orgId)
    return items.flatMap((item) =>
      contractToOffers(item, {
        origin: input.origin,
        destination: input.destination,
      })
    )
  }

  private async searchableItems(orgId: string) {
    await this.packs.ensureFreightInstalled(orgId)
    const rows = await this.dao.listActiveContracts(orgId)
    return rows
      .map(mapCatalogItem)
      .filter((item) => isCatalogItemSearchable(item))
  }
}
