import type { PackCatalog } from "@workspace/quotes"

import type { DocumentPackKind } from "../dao/document-template.dao"
import type { BookingPackCatalogService } from "./booking-pack-catalog.service"
import type { PackCatalogService } from "./pack-catalog.service"

export const FREIGHT_PACK_ID = "freight"

export async function resolvePack(
  packs: PackCatalogService,
  bookingPacks: BookingPackCatalogService,
  orgId: string,
  packKind: DocumentPackKind,
  packId?: string
): Promise<{ packKind: DocumentPackKind; packId: string; pack: PackCatalog }> {
  const service = packKind === "booking" ? bookingPacks : packs
  const pack = packId?.trim()
    ? await service.getPack(orgId, packId.trim())
    : await service.getInstalled(orgId)
  return { packKind, packId: pack.id || FREIGHT_PACK_ID, pack }
}

export function parsePackKind(value: string | undefined): DocumentPackKind {
  return value === "booking" ? "booking" : "quote"
}
