import type {
  PackCatalog,
  PackFieldCatalog,
  PackFieldType,
  PackObjectCatalog,
} from "@workspace/quotes-kernel"

import { PATHOLOGY_CLIENT_TYPES, PATHOLOGY_RATE_LISTS } from "./details-schema"

export const PATHOLOGY_PACK_ID = "pathology"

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

export const PATHOLOGY_PACK_CATALOG: PackCatalog = {
  id: PATHOLOGY_PACK_ID,
  label: "Pathology",
  version: 1,
  details: { product: "pathology-lab" },
  objects: [
    objectDef(0, "client", "Client", [
      field(0, "name", "Client", "text", {
        required: true,
        filterable: true,
        details: { path: "customerNameSnapshot" },
      }),
      field(1, "clientType", "Client type", "select", {
        details: {
          path: "details.clientType",
          options: [...PATHOLOGY_CLIENT_TYPES],
        },
      }),
      field(2, "email", "Email", "text", {
        details: { path: "customerEmailSnapshot" },
      }),
    ]),
    objectDef(1, "test", "Test", [
      field(0, "code", "Code", "text", { details: { path: "code" } }),
      field(1, "name", "Name", "text", {
        required: true,
        details: { path: "name" },
      }),
      field(2, "department", "Department", "text", {
        details: { path: "details.department" },
      }),
      field(3, "cpt", "CPT", "text", { details: { path: "code" } }),
      field(4, "specimen", "Specimen", "text", {
        details: { path: "details.specimen" },
      }),
      field(5, "tat", "TAT", "text", { details: { path: "details.tat" } }),
      field(6, "listPrice", "List price", "number", {
        details: { path: "sellAmount" },
      }),
    ]),
    objectDef(2, "panel", "Panel", [
      field(0, "name", "Name", "text", {
        required: true,
        details: { path: "name" },
      }),
      field(1, "packagePrice", "Package price", "number", {
        details: { path: "sellAmount" },
      }),
    ]),
    objectDef(3, "specimen", "Specimen requirement", [
      field(0, "specimen", "Type", "text", {
        details: { path: "details.specimen" },
      }),
      field(1, "container", "Container", "text", {
        details: { path: "details.container" },
      }),
    ]),
    objectDef(4, "rateList", "Rate list", [
      field(0, "rateListId", "Rate list", "select", {
        details: {
          path: "details.rateListId",
          options: [...PATHOLOGY_RATE_LISTS],
        },
      }),
    ]),
    objectDef(5, "surcharge", "Surcharge", [
      field(0, "name", "Name", "text", {
        required: true,
        details: { path: "name" },
      }),
      field(1, "sellAmount", "Sell", "number", {
        details: { path: "sellAmount" },
      }),
    ]),
    objectDef(6, "caseEstimate", "Case estimate", [
      field(0, "caseType", "Case type", "text", {
        details: { path: "details.caseType" },
      }),
    ]),
    objectDef(7, "terms", "Terms", [
      field(0, "tatSla", "TAT SLA", "text", {
        details: { path: "details.tatSla" },
      }),
      field(1, "paymentTerms", "Payment terms", "text", {
        details: { path: "details.paymentTerms" },
      }),
      field(2, "validTo", "Valid to", "date", {
        details: { path: "validTo" },
      }),
    ]),
  ],
  layouts: [
    {
      key: "desk",
      kind: "desk",
      details: {
        sections: [
          { key: "client", objectKey: "client" },
          { key: "tests", objectKeys: ["test", "panel"] },
          { key: "surcharges", objectKey: "surcharge" },
          { key: "terms", objectKeys: ["rateList", "terms"] },
        ],
      },
    },
    {
      key: "pdf",
      kind: "pdf",
      details: {
        sections: [
          { key: "client", objectKey: "client" },
          { key: "lines", objectKeys: ["test", "panel", "surcharge"] },
          { key: "terms", objectKey: "terms" },
        ],
      },
    },
  ],
}
