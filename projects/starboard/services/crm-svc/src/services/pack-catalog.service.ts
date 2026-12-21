import { FREIGHT_CRM_PACK, FREIGHT_CRM_PACK_ID } from "@workspace/crm"
import type { InstalledPackSummary, PackCatalog } from "@workspace/crm"

import type { PackCatalogDao } from "../dao/pack-catalog.dao"

export class PackCatalogServiceError extends Error {
  constructor(
    readonly code: "not_found",
    message: string
  ) {
    super(message)
    this.name = "PackCatalogServiceError"
  }
}

export class PackCatalogService {
  constructor(private readonly dao: PackCatalogDao) {}

  async listInstalled(orgId: string): Promise<InstalledPackSummary[]> {
    await this.ensureFreightInstalled(orgId)
    return this.dao.listInstalled(orgId)
  }

  async getInstalled(orgId: string): Promise<PackCatalog> {
    await this.ensureFreightInstalled(orgId)
    const catalog = await this.dao.getCatalog(FREIGHT_CRM_PACK_ID)
    if (!catalog) {
      throw new PackCatalogServiceError("not_found", "Installed pack not found")
    }
    return catalog
  }

  async getPack(orgId: string, packId: string): Promise<PackCatalog> {
    await this.ensureFreightInstalled(orgId)
    const installed = await this.dao.isInstalled(orgId, packId)
    if (!installed) {
      throw new PackCatalogServiceError("not_found", "Pack is not installed")
    }
    const catalog = await this.dao.getCatalog(packId)
    if (!catalog) {
      throw new PackCatalogServiceError("not_found", "Pack not found")
    }
    return catalog
  }

  async ensureFreightInstalled(orgId: string): Promise<void> {
    await this.dao.upsertCatalog(FREIGHT_CRM_PACK)
    await this.dao.ensureOrgPack(orgId, FREIGHT_CRM_PACK_ID, true)
  }
}
