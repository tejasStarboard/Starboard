import type { PackDetails } from "@workspace/quotes-kernel"

import type { CatalogStatus } from "./status"

/** Pack-agnostic catalog spine. Industry payload lives in `details`. */
export type CatalogItemRecord = {
  id: string
  orgId: string
  packId: string
  kind: string
  name: string
  status: CatalogStatus
  isActive: boolean
  validFrom: string | null
  validTo: string | null
  details: PackDetails
  createdAt: string
  updatedAt: string
}
