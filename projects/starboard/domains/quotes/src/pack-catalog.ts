import type {
  PackCatalog,
  PackFieldCatalog,
  PackFieldType,
  PackObjectCatalog,
} from "@workspace/quotes-kernel"

import { INCOTERMS } from "./incoterms"
import { FREIGHT_LANE_MODES } from "./modes"

export const FREIGHT_PACK_ID = "freight"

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

const quoteObject = objectDef(0, "quote", "Shipment", [
  field(0, "incoterm", "Incoterm", "select", {
    details: { path: "details.incoterm", options: [...INCOTERMS] },
  }),
  field(1, "commodity", "Commodity", "text", {
    details: { path: "details.commodity" },
  }),
  field(2, "direction", "Direction", "select", {
    details: { path: "direction", options: ["export", "import"] },
  }),
  field(3, "displayCurrency", "Currency", "select", {
    details: { path: "displayCurrency" },
  }),
  field(4, "frequency", "Frequency", "select", {
    details: { path: "frequency", options: ["once", "weekly", "biweekly"] },
  }),
])

const routingObject = objectDef(1, "routing", "Routing", [
  field(0, "mode", "Mode", "select", {
    required: true,
    filterable: true,
    details: { path: "mode", options: [...FREIGHT_LANE_MODES] },
  }),
  field(1, "origin", "Origin", "text", {
    filterable: true,
    details: { path: "originName" },
  }),
  field(2, "destination", "Destination", "text", {
    filterable: true,
    details: { path: "destinationName" },
  }),
  field(3, "originVia", "Origin via", "text", {
    details: { path: "details.originViaName" },
  }),
  field(4, "destinationVia", "Destination via", "text", {
    details: { path: "details.destinationViaName" },
  }),
  field(5, "pol", "POL", "text", {
    filterable: true,
    details: { path: "originCode" },
  }),
  field(6, "pod", "POD", "text", {
    filterable: true,
    details: { path: "destinationCode" },
  }),
])

const cargoObject = objectDef(2, "cargo", "Cargo", [
  field(0, "cargoType", "Cargo type", "select", {
    details: { path: "details.cargoType" },
  }),
  field(1, "pieces", "Pieces", "number", {
    details: { path: "details.pieces" },
  }),
  field(2, "weightKg", "Weight (kg)", "number", {
    details: { path: "details.weightKg" },
  }),
  field(3, "volumeCbm", "Volume (cbm)", "number", {
    details: { path: "details.volumeCbm" },
  }),
  field(4, "chargeableWeightKg", "Chargeable weight (kg)", "number", {
    details: { path: "details.chargeableWeightKg" },
  }),
  field(5, "isHazmat", "Hazmat", "boolean", {
    details: { path: "details.isHazmat" },
  }),
  field(6, "notes", "Notes", "text", { details: { path: "details.notes" } }),
])

const equipmentObject = objectDef(3, "equipment", "Equipment", [
  field(0, "containerType", "Container type", "select", {
    details: { path: "details.containerType" },
  }),
  field(1, "containerQty", "Container qty", "number", {
    details: { path: "details.containerQty" },
  }),
  field(2, "freeDays", "Free days", "number", {
    details: { path: "details.freeDays" },
  }),
  field(3, "demurrageNotes", "Demurrage notes", "text", {
    details: { path: "details.demurrageNotes" },
  }),
])

const chargeObject = objectDef(4, "charge", "Charge", [
  field(0, "code", "Code", "text", { details: { path: "code" } }),
  field(1, "name", "Name", "text", {
    required: true,
    details: { path: "name" },
  }),
  field(2, "kind", "Kind", "select", { details: { path: "kind" } }),
  field(3, "quantity", "Quantity", "number", {
    details: { path: "details.quantity" },
  }),
  field(4, "buyAmount", "Buy", "number", { details: { path: "buyAmount" } }),
  field(5, "sellAmount", "Sell", "number", { details: { path: "sellAmount" } }),
  field(6, "currency", "Currency", "text", { details: { path: "currency" } }),
])

const accessorialObject = objectDef(5, "accessorial", "Accessorial", [
  field(0, "name", "Name", "text", {
    required: true,
    details: { path: "name" },
  }),
  field(1, "kind", "Kind", "select", { details: { path: "kind" } }),
  field(2, "buyAmount", "Buy", "number", { details: { path: "buyAmount" } }),
  field(3, "sellAmount", "Sell", "number", { details: { path: "sellAmount" } }),
])

export const FREIGHT_PACK_CATALOG: PackCatalog = {
  id: FREIGHT_PACK_ID,
  label: "Freight",
  version: 1,
  details: { product: "starboard" },
  objects: [
    quoteObject,
    routingObject,
    cargoObject,
    equipmentObject,
    chargeObject,
    accessorialObject,
  ],
  layouts: [
    {
      key: "desk",
      kind: "desk",
      details: {
        sections: [
          { key: "header", objectKey: "quote" },
          { key: "route", objectKey: "routing" },
          { key: "load", objectKeys: ["equipment", "cargo"] },
          { key: "charges", objectKeys: ["charge", "accessorial"] },
        ],
      },
    },
    {
      key: "pdf",
      kind: "pdf",
      details: {
        sections: [
          { key: "header", objectKey: "quote" },
          { key: "lanes", objectKey: "routing" },
          { key: "cargo", objectKeys: ["equipment", "cargo"] },
          { key: "charges", objectKeys: ["charge", "accessorial"] },
        ],
      },
    },
  ],
}
