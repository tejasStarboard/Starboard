import { describe, expect, test } from "vite-plus/test"
import {
  FREIGHT_PACK_CATALOG,
  FREIGHT_PACK_ID,
  type InstalledPackSummary,
  type PackCatalog,
} from "@workspace/quotes"

import type { PackCatalogDao } from "../dao/pack-catalog.dao"
import { PackCatalogService } from "./pack-catalog.service"

class MemoryPackCatalogDao {
  catalog: PackCatalog | null = null
  installed = new Map<string, InstalledPackSummary[]>()

  async upsertCatalog(catalog: PackCatalog): Promise<void> {
    this.catalog = catalog
  }

  async ensureOrgPack(
    orgId: string,
    packId: string,
    isDefault: boolean
  ): Promise<void> {
    const current = this.installed.get(orgId) ?? []
    if (current.some((item) => item.id === packId)) return
    this.installed.set(orgId, [
      ...current,
      { id: packId, label: this.catalog?.label ?? packId, isDefault },
    ])
  }

  async listInstalled(orgId: string): Promise<InstalledPackSummary[]> {
    return this.installed.get(orgId) ?? []
  }

  async getCatalog(packId: string): Promise<PackCatalog | null> {
    return this.catalog?.id === packId ? this.catalog : null
  }

  async isInstalled(orgId: string, packId: string): Promise<boolean> {
    return (this.installed.get(orgId) ?? []).some((item) => item.id === packId)
  }
}

describe("PackCatalogService", () => {
  test("installs freight and returns the catalog", async () => {
    const dao = new MemoryPackCatalogDao()
    const service = new PackCatalogService(dao as unknown as PackCatalogDao)

    const pack = await service.getInstalled("org-1")
    expect(pack.id).toBe(FREIGHT_PACK_ID)
    expect(pack.objects.map((object) => object.key)).toEqual(
      FREIGHT_PACK_CATALOG.objects.map((object) => object.key)
    )
    expect(await service.listInstalled("org-1")).toEqual([
      { id: FREIGHT_PACK_ID, label: "Freight", isDefault: true },
    ])
  })

  test("rejects a pack that is not installed", async () => {
    const dao = new MemoryPackCatalogDao()
    const service = new PackCatalogService(dao as unknown as PackCatalogDao)
    await expect(
      service.getPack("org-1", "unknown-pack")
    ).rejects.toMatchObject({
      code: "not_found",
    })
  })
})
