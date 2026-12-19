import {
  PATHOLOGY_PACK_CATALOG,
  PATHOLOGY_PACK_ID,
  type InstalledPackSummary,
  type PackCatalog,
} from "@pathology-lab/quotes"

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
    await this.ensurePathologyInstalled(orgId)
    return this.dao.listInstalled(orgId)
  }

  async getInstalled(orgId: string): Promise<PackCatalog> {
    await this.ensurePathologyInstalled(orgId)
    const catalog = await this.dao.getCatalog(PATHOLOGY_PACK_ID)
    if (!catalog) {
      throw new PackCatalogServiceError("not_found", "Installed pack not found")
    }
    return catalog
  }

  async getPack(orgId: string, packId: string): Promise<PackCatalog> {
    await this.ensurePathologyInstalled(orgId)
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

  private async ensurePathologyInstalled(orgId: string): Promise<void> {
    await this.dao.upsertCatalog(PATHOLOGY_PACK_CATALOG)
    await this.dao.ensureOrgPack(orgId, PATHOLOGY_PACK_ID, true)
  }
}
