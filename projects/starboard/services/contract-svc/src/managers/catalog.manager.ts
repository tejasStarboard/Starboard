import type {
  CatalogItemRecord,
  ContractLaneListQuery,
  ContractLanePage,
} from "@workspace/contract"

import type {
  CatalogService,
  ContractListQuery,
  ContractWriteInput,
} from "../services/catalog.service"

export class CatalogManager {
  constructor(private readonly service: CatalogService) {}

  listContracts(
    orgId: string,
    query: ContractListQuery
  ): Promise<CatalogItemRecord[]> {
    return this.service.listContracts(orgId, query)
  }

  getContract(orgId: string, id: string): Promise<CatalogItemRecord> {
    return this.service.getContract(orgId, id)
  }

  listContractLanes(
    orgId: string,
    id: string,
    query: ContractLaneListQuery
  ): Promise<ContractLanePage> {
    return this.service.listContractLanes(orgId, id, query)
  }

  createContract(
    orgId: string,
    input: ContractWriteInput
  ): Promise<CatalogItemRecord> {
    return this.service.createContract(orgId, input)
  }

  updateContract(
    orgId: string,
    id: string,
    input: ContractWriteInput
  ): Promise<CatalogItemRecord> {
    return this.service.updateContract(orgId, id, input)
  }

  deleteContract(orgId: string, id: string): Promise<void> {
    return this.service.deleteContract(orgId, id)
  }
}
