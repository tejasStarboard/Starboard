import type { PackCatalog } from "@workspace/quotes"

import type { PackCatalogDao } from "../dao/pack-catalog.dao"
import { PackCatalogServiceError } from "./pack-catalog.service"

const FREIGHT_BOOKING_PACK_ID = "freight"

const FREIGHT_BOOKING_PACK_CATALOG: PackCatalog = {
  id: FREIGHT_BOOKING_PACK_ID,
  label: "Freight",
  version: 1,
  details: { product: "starboard" },
  objects: [
    {
      key: "booking",
      label: "Booking",
      sortOrder: 0,
      details: {},
      fields: [
        {
          key: "mode",
          label: "Mode",
          fieldType: "select",
          required: true,
          filterable: true,
          hidden: false,
          sortOrder: 0,
          details: { path: "details.mode" },
        },
        {
          key: "carrierSlug",
          label: "Carrier",
          fieldType: "text",
          required: true,
          filterable: true,
          hidden: false,
          sortOrder: 1,
          details: { path: "details.carrierSlug" },
        },
      ],
    },
    {
      key: "cargo",
      label: "Cargo",
      sortOrder: 1,
      details: {},
      fields: [
        {
          key: "containerTypes",
          label: "Container types",
          fieldType: "text",
          required: false,
          filterable: false,
          hidden: false,
          sortOrder: 0,
          details: { path: "details.form.containerTypes" },
        },
        {
          key: "weight",
          label: "Weight",
          fieldType: "text",
          required: false,
          filterable: false,
          hidden: false,
          sortOrder: 1,
          details: { path: "details.form.weight" },
        },
        {
          key: "qty",
          label: "Quantity",
          fieldType: "number",
          required: false,
          filterable: false,
          hidden: false,
          sortOrder: 2,
          details: { path: "details.form.qty" },
        },
        {
          key: "cargoDescription",
          label: "Cargo description",
          fieldType: "text",
          required: false,
          filterable: false,
          hidden: false,
          sortOrder: 3,
          details: { path: "details.form.cargoDescription" },
        },
        {
          key: "bookingParty",
          label: "Booking party",
          fieldType: "text",
          required: false,
          filterable: false,
          hidden: false,
          sortOrder: 4,
          details: { path: "details.form.bookingParty" },
        },
        {
          key: "shipper",
          label: "Shipper",
          fieldType: "text",
          required: false,
          filterable: false,
          hidden: false,
          sortOrder: 5,
          details: { path: "details.form.shipper" },
        },
      ],
    },
    {
      key: "carrier",
      label: "Carrier form",
      sortOrder: 2,
      details: {},
      fields: [
        {
          key: "extras",
          label: "Carrier fields",
          fieldType: "text",
          required: false,
          filterable: false,
          hidden: false,
          sortOrder: 0,
          details: { path: "details.form.extras" },
        },
      ],
    },
  ],
  layouts: [],
}

export class BookingPackCatalogService {
  constructor(private readonly dao: PackCatalogDao) {}

  async getInstalled(orgId: string): Promise<PackCatalog> {
    await this.ensureFreightInstalled(orgId)
    const catalog = await this.dao.getCatalog(FREIGHT_BOOKING_PACK_ID)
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

  private async ensureFreightInstalled(orgId: string): Promise<void> {
    await this.dao.upsertCatalog(FREIGHT_BOOKING_PACK_CATALOG)
    await this.dao.ensureOrgPack(orgId, FREIGHT_BOOKING_PACK_ID, true)
  }
}
