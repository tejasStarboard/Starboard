import {
  FREIGHT_CONTRACT_PACK_ID,
  RATE_CONTRACT_KIND,
  emptyFreightRateContractDetails,
  freightRateContractDetailsSchema,
  withFreightRowCurrencies,
  isCatalogItemSearchable,
  isCatalogStatus,
  pageContractLanes,
  readFreightRateContractDetails,
  type CatalogItemRecord,
  type ContractLaneListQuery,
  type ContractLanePage,
} from "@workspace/contract"
import { isFreightLaneMode } from "@workspace/quotes"

import { asJson, mapCatalogItem, parseDate } from "../catalog-map"
import type { CatalogItemListDao } from "../dao/catalog-item-list.dao"
import type { CatalogItemWriteDao } from "../dao/catalog-item-write.dao"
import type { PackCatalogService } from "./pack-catalog.service"

export class CatalogServiceError extends Error {
  constructor(
    readonly code: "not_found" | "invalid",
    message: string
  ) {
    super(message)
    this.name = "CatalogServiceError"
  }
}

export type ContractWriteInput = {
  name?: string
  status?: string
  validFrom?: string | null
  validTo?: string | null
  isActive?: boolean
  details?: unknown
}

export type ContractListQuery = {
  q?: string
  status?: string
  mode?: string
  carrier?: string
}

function matchesText(value: string | null | undefined, needle?: string) {
  const query = needle?.trim().toLowerCase()
  if (!query) return true
  return (value ?? "").toLowerCase().includes(query)
}

export class CatalogService {
  constructor(
    private readonly listDao: CatalogItemListDao,
    private readonly writeDao: CatalogItemWriteDao,
    private readonly packs: PackCatalogService
  ) {}

  async listContracts(
    orgId: string,
    query: ContractListQuery = {}
  ): Promise<CatalogItemRecord[]> {
    await this.packs.ensureFreightInstalled(orgId)
    const rows = await this.listDao.list(orgId, {
      q: query.q,
      status: query.status,
      kind: RATE_CONTRACT_KIND,
    })
    return rows.map(mapCatalogItem).filter((item) => {
      const details = readFreightRateContractDetails(item.details)
      if (query.mode && details.mode !== query.mode) return false
      if (!matchesText(details.carrierName, query.carrier)) return false
      return true
    })
  }

  async getContract(orgId: string, id: string): Promise<CatalogItemRecord> {
    const row = await this.listDao.get(orgId, id)
    if (!row || row.kind !== RATE_CONTRACT_KIND) {
      throw new CatalogServiceError("not_found", "Contract not found")
    }
    return mapCatalogItem(row)
  }

  async listContractLanes(
    orgId: string,
    id: string,
    query: ContractLaneListQuery
  ): Promise<ContractLanePage> {
    const item = await this.getContract(orgId, id)
    const details = readFreightRateContractDetails(item.details)
    return pageContractLanes(details.rates, query)
  }

  async createContract(
    orgId: string,
    input: ContractWriteInput
  ): Promise<CatalogItemRecord> {
    await this.packs.ensureFreightInstalled(orgId)
    const details = this.parseDetails(
      input.details ?? emptyFreightRateContractDetails()
    )
    const row = await this.writeDao.create({
      orgId,
      packId: FREIGHT_CONTRACT_PACK_ID,
      kind: RATE_CONTRACT_KIND,
      name: input.name?.trim() || "Untitled contract",
      status: this.parseStatus(input.status) ?? "draft",
      isActive: input.isActive ?? true,
      validFrom: parseDate(input.validFrom),
      validTo: parseDate(input.validTo),
      details: asJson(details),
    })
    return mapCatalogItem(row)
  }

  async updateContract(
    orgId: string,
    id: string,
    input: ContractWriteInput
  ): Promise<CatalogItemRecord> {
    await this.getContract(orgId, id)
    const details =
      input.details === undefined ? undefined : this.parseDetails(input.details)
    const row = await this.writeDao.update(orgId, id, {
      name: input.name?.trim() || undefined,
      status: this.parseStatus(input.status),
      isActive:
        typeof input.isActive === "boolean" ? input.isActive : undefined,
      validFrom:
        input.validFrom === undefined ? undefined : parseDate(input.validFrom),
      validTo:
        input.validTo === undefined ? undefined : parseDate(input.validTo),
      details: details ? asJson(details) : undefined,
    })
    if (!row) throw new CatalogServiceError("not_found", "Contract not found")
    return mapCatalogItem(row)
  }

  async deleteContract(orgId: string, id: string): Promise<void> {
    await this.getContract(orgId, id)
    const removed = await this.writeDao.remove(orgId, id)
    if (!removed) {
      throw new CatalogServiceError("not_found", "Contract not found")
    }
  }

  isSearchable(item: CatalogItemRecord): boolean {
    return isCatalogItemSearchable(item)
  }

  private parseStatus(value: string | undefined) {
    if (value == null || value === "") return undefined
    if (!isCatalogStatus(value)) {
      throw new CatalogServiceError("invalid", "Unknown contract status")
    }
    return value
  }

  private parseDetails(value: unknown) {
    const parsed = freightRateContractDetailsSchema.safeParse(value)
    if (!parsed.success) {
      throw new CatalogServiceError("invalid", "Invalid contract details")
    }
    if (!isFreightLaneMode(parsed.data.mode)) {
      throw new CatalogServiceError("invalid", "Unknown contract mode")
    }
    return withFreightRowCurrencies(parsed.data)
  }
}
