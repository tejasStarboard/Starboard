import type {
  PackCatalog,
  PackFieldCatalog,
  PackFieldType,
  PackObjectCatalog,
} from "@workspace/catalog-kernel"

import { FREIGHT_LANE_MODES } from "@workspace/quotes"

export const FREIGHT_CONTRACT_PACK_ID = "freight"

function field(
  sortOrder: number,
  key: string,
  label: string,
  fieldType: PackFieldType,
  extras: Partial<
    Pick<PackFieldCatalog, "required" | "filterable" | "hidden" | "details">
  > = {}
): PackFieldCatalog {
  return {
    key,
    label,
    fieldType,
    required: extras.required ?? false,
    filterable: extras.filterable ?? false,
    hidden: extras.hidden ?? false,
    sortOrder,
    details: extras.details ?? {},
  }
}

function objectDef(
  sortOrder: number,
  key: string,
  label: string,
  fields: PackFieldCatalog[]
): PackObjectCatalog {
  return { key, label, sortOrder, details: {}, fields }
}

const contractObject = objectDef(0, "contract", "Contract", [
  field(0, "name", "Name", "text", {
    required: true,
    filterable: true,
    details: { path: "name" },
  }),
  field(1, "contractNumber", "Contract number", "text", {
    filterable: true,
    details: { path: "details.contractNumber" },
  }),
  field(2, "carrierName", "Carrier", "text", {
    required: true,
    filterable: true,
    details: { path: "details.carrierName" },
  }),
  field(3, "vendorName", "Vendor", "text", {
    filterable: true,
    details: { path: "details.vendorName" },
  }),
  field(4, "mode", "Mode", "select", {
    required: true,
    filterable: true,
    details: { path: "details.mode", options: [...FREIGHT_LANE_MODES] },
  }),
  field(5, "currency", "Currency", "text", {
    details: { path: "details.currency" },
  }),
  field(6, "validFrom", "Valid from", "date", {
    filterable: true,
    details: { path: "validFrom" },
  }),
  field(7, "validTo", "Valid to", "date", {
    filterable: true,
    details: { path: "validTo" },
  }),
])

const rateObject = objectDef(1, "rate", "Rate", [
  field(0, "origin", "Origin", "text", {
    required: true,
    filterable: true,
    details: { path: "details.rates.origin" },
  }),
  field(1, "destination", "Destination", "text", {
    required: true,
    filterable: true,
    details: { path: "details.rates.destination" },
  }),
  field(2, "transitDaysMin", "Transit min", "number", {
    details: { path: "details.rates.transitDaysMin" },
  }),
  field(3, "transitDaysMax", "Transit max", "number", {
    details: { path: "details.rates.transitDaysMax" },
  }),
])

const equipmentObject = objectDef(2, "equipment", "Equipment", [
  field(0, "equipmentType", "Equipment", "text", {
    required: true,
    filterable: true,
    details: { path: "details.rates.equipment.equipmentType" },
  }),
  field(1, "buyAmount", "Buy", "number", {
    details: { path: "details.rates.equipment.buyAmount" },
  }),
  field(2, "calcMethod", "Calc method", "select", {
    details: {
      path: "details.rates.equipment.calcMethod",
      options: ["flat", "per_unit"],
    },
  }),
])

const chargeObject = objectDef(3, "charge", "Charge", [
  field(0, "name", "Name", "text", {
    required: true,
    details: { path: "details.rates.charges.name" },
  }),
  field(1, "kind", "Kind", "select", {
    details: { path: "details.rates.charges.kind" },
  }),
  field(2, "buyAmount", "Buy", "number", {
    details: { path: "details.rates.charges.buyAmount" },
  }),
  field(3, "equipmentType", "Equipment", "text", {
    details: { path: "details.rates.charges.equipmentType" },
  }),
])

export const FREIGHT_CONTRACT_PACK: PackCatalog = {
  id: FREIGHT_CONTRACT_PACK_ID,
  label: "Freight contracts",
  version: 1,
  details: { product: "starboard" },
  objects: [contractObject, rateObject, equipmentObject, chargeObject],
  layouts: [
    {
      key: "desk",
      kind: "desk",
      details: {
        sections: [
          { key: "header", objectKey: "contract" },
          { key: "rates", objectKey: "rate" },
          { key: "equipment", objectKey: "equipment" },
          { key: "charges", objectKey: "charge" },
        ],
      },
    },
  ],
}
