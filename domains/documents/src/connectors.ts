import type { PackCatalog, PackFieldCatalog } from "@workspace/quotes-kernel"

import type { DocumentPackKind, ValueFormat } from "./canvas-types"
import { fieldPath, isCustomerField } from "./resolve"

export type ConnectorGroup = "company" | "record" | "pack" | "row"

export type DataConnector = {
  id: string
  label: string
  group: ConnectorGroup
  format: ValueFormat
  collectionKey?: string
  objectKey?: string
  fieldKey?: string
}

const COMPANY_CONNECTORS: DataConnector[] = [
  {
    id: "company.name",
    label: "Company name",
    group: "company",
    format: "text",
  },
  {
    id: "company.legalName",
    label: "Legal name",
    group: "company",
    format: "text",
  },
  {
    id: "company.website",
    label: "Company website",
    group: "company",
    format: "text",
  },
  {
    id: "company.phone",
    label: "Company phone",
    group: "company",
    format: "text",
  },
  {
    id: "company.address",
    label: "Company address",
    group: "company",
    format: "text",
  },
  {
    id: "company.logo",
    label: "Company logo",
    group: "company",
    format: "text",
  },
]

const QUOTE_RECORD_CONNECTORS: DataConnector[] = [
  {
    id: "record.quoteNumber",
    label: "Quote number",
    group: "record",
    format: "text",
  },
  { id: "record.shortId", label: "Quote ID", group: "record", format: "text" },
  {
    id: "record.customerName",
    label: "Customer",
    group: "record",
    format: "text",
  },
  {
    id: "record.customerEmail",
    label: "Customer email",
    group: "record",
    format: "text",
  },
  {
    id: "record.validTo",
    label: "Valid until",
    group: "record",
    format: "date",
  },
  {
    id: "record.totalSellAmount",
    label: "Grand total",
    group: "record",
    format: "money",
  },
  {
    id: "record.displayCurrency",
    label: "Currency",
    group: "record",
    format: "text",
  },
  { id: "record.status", label: "Status", group: "record", format: "text" },
  {
    id: "record.proposalNumber",
    label: "Proposal number",
    group: "record",
    format: "text",
  },
  {
    id: "record.dateSubmitted",
    label: "Date submitted",
    group: "record",
    format: "text",
  },
  {
    id: "record.validUntilDisplay",
    label: "Valid until display",
    group: "record",
    format: "text",
  },
  {
    id: "record.routeBanner",
    label: "Route banner",
    group: "record",
    format: "text",
  },
  {
    id: "record.serviceLabel",
    label: "Service",
    group: "record",
    format: "text",
  },
  {
    id: "record.originCountry",
    label: "Origin country",
    group: "record",
    format: "text",
  },
  {
    id: "record.destinationCountry",
    label: "Destination country",
    group: "record",
    format: "text",
  },
  {
    id: "record.description",
    label: "Description of goods",
    group: "record",
    format: "text",
  },
  {
    id: "record.paymentTerms",
    label: "Payment terms",
    group: "record",
    format: "text",
  },
  {
    id: "record.insurance",
    label: "Insurance",
    group: "record",
    format: "text",
  },
  {
    id: "record.grandTotalDisplay",
    label: "Grand total display",
    group: "record",
    format: "text",
  },
]

const PROPOSAL_ROW_CONNECTORS: Record<string, DataConnector[]> = {
  proposalEquipment: [
    {
      id: "row.proposalEquipment.containerType",
      label: "Container type",
      group: "row",
      format: "text",
      objectKey: "proposalEquipment",
      fieldKey: "containerType",
      collectionKey: "proposalEquipment",
    },
    {
      id: "row.proposalEquipment.quantity",
      label: "Quantity",
      group: "row",
      format: "text",
      objectKey: "proposalEquipment",
      fieldKey: "quantity",
      collectionKey: "proposalEquipment",
    },
  ],
  price: [
    "title",
    "freightName",
    "freightAmount",
    "carrier",
    "transit",
    "route",
    "expiry",
    "extraNames",
    "extraAmounts",
    "subtotalLabel",
    "subtotal",
  ].map((fieldKey) => ({
    id: `row.price.${fieldKey}`,
    label: fieldKey,
    group: "row" as const,
    format: "text" as const,
    objectKey: "price",
    fieldKey,
    collectionKey: "price",
  })),
}

const BOOKING_RECORD_CONNECTORS: DataConnector[] = [
  {
    id: "record.bookingId",
    label: "Booking ID",
    group: "record",
    format: "text",
  },
  {
    id: "record.quoteNumber",
    label: "Quote number",
    group: "record",
    format: "text",
  },
  {
    id: "record.customerName",
    label: "Customer",
    group: "record",
    format: "text",
  },
  { id: "record.status", label: "Status", group: "record", format: "text" },
  { id: "record.mode", label: "Mode", group: "record", format: "text" },
  { id: "record.carrier", label: "Carrier", group: "record", format: "text" },
  {
    id: "record.originName",
    label: "Origin",
    group: "record",
    format: "text",
  },
  {
    id: "record.destinationName",
    label: "Destination",
    group: "record",
    format: "text",
  },
]

function formatForField(field: PackFieldCatalog): ValueFormat {
  if (field.fieldType === "number" && /amount|sell|total/i.test(field.key)) {
    return "money"
  }
  if (field.fieldType === "date") return "date"
  return "text"
}

function packConnectors(pack: PackCatalog): DataConnector[] {
  const items: DataConnector[] = []
  for (const object of pack.objects) {
    for (const field of object.fields.filter(isCustomerField)) {
      items.push({
        id: `pack.${object.key}.${field.key}`,
        label: `${object.label}: ${field.label}`,
        group: "pack",
        format: formatForField(field),
        objectKey: object.key,
        fieldKey: field.key,
        collectionKey: object.key,
      })
    }
  }
  return items
}

export function connectorCatalog(
  packKind: DocumentPackKind,
  pack: PackCatalog
): DataConnector[] {
  return [
    ...COMPANY_CONNECTORS,
    ...(packKind === "booking"
      ? BOOKING_RECORD_CONNECTORS
      : QUOTE_RECORD_CONNECTORS),
    ...packConnectors(pack),
  ]
}

export function rowConnectors(
  pack: PackCatalog,
  collectionKey: string
): DataConnector[] {
  const extra = PROPOSAL_ROW_CONNECTORS[collectionKey]
  if (extra) return extra
  const object = pack.objects.find((item) => item.key === collectionKey)
  if (!object) return []
  return object.fields.filter(isCustomerField).map((field) => ({
    id: `row.${object.key}.${field.key}`,
    label: field.label,
    group: "row" as const,
    format: formatForField(field),
    objectKey: object.key,
    fieldKey: field.key,
    collectionKey: object.key,
  }))
}

export function collectionKeys(pack: PackCatalog): Array<{
  key: string
  label: string
}> {
  return pack.objects.map((object) => ({
    key: object.key,
    label: object.label,
  }))
}

export function findConnector(
  connectors: DataConnector[],
  id: string | undefined
): DataConnector | undefined {
  if (!id) return undefined
  return connectors.find((item) => item.id === id)
}

export function packFieldPath(field: PackFieldCatalog): string {
  return fieldPath(field)
}
