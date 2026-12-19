import type { InstalledPackSummary, PackCatalog } from "@pathology-lab/quotes"

import type { PackCatalogService } from "../services/pack-catalog.service"

export class PackCatalogManager {
  constructor(private readonly service: PackCatalogService) {}

  listInstalled(orgId: string): Promise<InstalledPackSummary[]> {
    return this.service.listInstalled(orgId)
  }

  getInstalled(orgId: string): Promise<PackCatalog> {
    return this.service.getInstalled(orgId)
  }

  getPack(orgId: string, packId: string): Promise<PackCatalog> {
    return this.service.getPack(orgId, packId)
  }
}
