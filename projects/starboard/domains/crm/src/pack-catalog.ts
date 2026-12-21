import type {
  PackCatalog,
  PackFieldCatalog,
  PackFieldType,
  PackObjectCatalog,
} from "@workspace/crm-kernel"
import { COMPANY_TYPES } from "@workspace/quotes"

export const FREIGHT_CRM_PACK_ID = "freight"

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

const roleOptions = COMPANY_TYPES.map((item) => item.value)

export const FREIGHT_CRM_PACK: PackCatalog = {
  id: FREIGHT_CRM_PACK_ID,
  label: "Freight CRM",
  version: 1,
  details: { product: "starboard" },
  objects: [
    objectDef(0, "account", "Account", [
      field(0, "name", "Name", "text", {
        required: true,
        filterable: true,
        details: { path: "name" },
      }),
      field(1, "roles", "Roles", "select", {
        filterable: true,
        details: { path: "details.roles", options: roleOptions },
      }),
      field(2, "phone", "Phone", "text", {
        details: { path: "details.phone" },
      }),
      field(3, "website", "Website", "text", {
        details: { path: "details.website" },
      }),
      field(4, "capabilities", "Capabilities", "text", {
        details: { path: "details.capabilities" },
      }),
    ]),
    objectDef(1, "contact", "Contact", [
      field(0, "name", "Name", "text", {
        required: true,
        filterable: true,
        details: { path: "name" },
      }),
      field(1, "email", "Email", "text", {
        filterable: true,
        details: { path: "email" },
      }),
      field(2, "accountId", "Account", "text", {
        details: { path: "accountId" },
      }),
    ]),
    objectDef(2, "lead", "Lead", [
      field(0, "name", "Name", "text", {
        required: true,
        filterable: true,
        details: { path: "name" },
      }),
      field(1, "companyName", "Company", "text", {
        filterable: true,
        details: { path: "companyName" },
      }),
    ]),
    objectDef(3, "opportunity", "Opportunity", [
      field(0, "name", "Name", "text", {
        required: true,
        filterable: true,
        details: { path: "name" },
      }),
      field(1, "stage", "Stage", "select", {
        filterable: true,
        details: { path: "stage" },
      }),
      field(2, "amount", "Amount", "number", { details: { path: "amount" } }),
    ]),
    objectDef(4, "activity", "Activity", [
      field(0, "subject", "Subject", "text", {
        required: true,
        filterable: true,
        details: { path: "subject" },
      }),
      field(1, "kind", "Kind", "select", {
        filterable: true,
        details: { path: "kind" },
      }),
    ]),
    objectDef(5, "case", "Case", [
      field(0, "subject", "Subject", "text", {
        required: true,
        filterable: true,
        details: { path: "subject" },
      }),
    ]),
    objectDef(6, "campaign", "Campaign", [
      field(0, "name", "Name", "text", {
        required: true,
        filterable: true,
        details: { path: "name" },
      }),
    ]),
    objectDef(7, "rate_request", "Rate request", [
      field(0, "name", "Name", "text", {
        required: true,
        filterable: true,
        details: { path: "name" },
      }),
      field(1, "origin", "Origin", "text", {
        filterable: true,
        details: { path: "details.origin" },
      }),
      field(2, "destination", "Destination", "text", {
        filterable: true,
        details: { path: "details.destination" },
      }),
      field(3, "service", "Service", "select", {
        filterable: true,
        details: {
          path: "details.service",
          options: ["carriage", "origin", "destination"],
        },
      }),
    ]),
  ],
  layouts: [
    {
      key: "desk",
      kind: "desk",
      details: {
        sections: [
          { key: "accounts", objectKey: "account" },
          { key: "contacts", objectKey: "contact" },
          { key: "pipeline", objectKey: "opportunity" },
          { key: "sourcing", objectKey: "rate_request" },
        ],
      },
    },
  ],
}
