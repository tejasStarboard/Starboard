import { apiRequest } from "@workspace/api-client"
import type { InstalledPackSummary, PackCatalog } from "@workspace/quotes"

export async function listInstalledPacks(): Promise<InstalledPackSummary[]> {
  const body = await apiRequest<{ items: InstalledPackSummary[] }>(
    "/api/v1/quotes/packs"
  )
  return body.items
}

export async function getInstalledPack(): Promise<PackCatalog> {
  return apiRequest<PackCatalog>("/api/v1/quotes/packs/installed")
}
