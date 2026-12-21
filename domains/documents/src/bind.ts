import type { PackCatalog, PackFieldCatalog } from "@workspace/quotes-kernel"

import type { ValueFormat } from "./canvas-types"
import { findConnector, type DataConnector } from "./connectors"
import { fieldPath, formatBindValue, objectRow, readPath } from "./resolve"
import type { BindableRecord, LetterheadFields } from "./types"

function joinAddress(letterhead: LetterheadFields): string {
  return [
    letterhead.addressLine1,
    letterhead.addressLine2,
    [letterhead.city, letterhead.state].filter(Boolean).join(", "),
    [letterhead.country, letterhead.zip].filter(Boolean).join(" "),
  ]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(", ")
}

export function formatConnectorValue(
  value: unknown,
  format: ValueFormat,
  currency?: string
): string {
  if (value == null || value === "") return ""
  if (format === "money") {
    const amount = typeof value === "number" ? value : Number(value)
    if (Number.isFinite(amount)) {
      try {
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: currency || "USD",
        }).format(amount)
      } catch {
        return typeof value === "string" ? value : String(amount)
      }
    }
  }
  if (format === "date") {
    const date =
      value instanceof Date
        ? value
        : typeof value === "string" || typeof value === "number"
          ? new Date(String(value))
          : null
    if (date && !Number.isNaN(date.getTime())) {
      return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    }
  }
  return formatBindValue(value)
}

function companyValue(
  connectorId: string,
  letterhead: LetterheadFields
): unknown {
  switch (connectorId) {
    case "company.name":
      return letterhead.name
    case "company.legalName":
      return letterhead.legalName
    case "company.website":
      return letterhead.website
    case "company.phone":
      return letterhead.phone
    case "company.address":
      return joinAddress(letterhead)
    case "company.logo":
      return letterhead.logoUrl
    default:
      return undefined
  }
}

function rawFieldValue(
  row: Record<string, unknown>,
  field: PackFieldCatalog
): unknown {
  const path = fieldPath(field)
  const direct = readPath(row, path)
  if (direct !== undefined) return direct
  const nested = readPath(row.details, path.replace(/^details\./, ""))
  if (nested !== undefined) return nested
  return row[field.key]
}

function recordValue(connectorId: string, record: BindableRecord): unknown {
  const fields = record.fields
  switch (connectorId) {
    case "record.quoteNumber":
      return fields.quoteNumber
    case "record.shortId":
      return fields.shortId
    case "record.customerName":
      return fields.customerNameSnapshot ?? fields.customerName
    case "record.customerEmail":
      return fields.customerEmailSnapshot
    case "record.validTo":
      return fields.validTo
    case "record.totalSellAmount":
      return fields.totalSellAmount
    case "record.displayCurrency":
      return fields.displayCurrency
    case "record.status":
      return fields.status
    case "record.bookingId":
      return fields.bookingId ?? fields.id
    case "record.mode":
      return fields.mode
    case "record.carrier":
      return fields.carrierSlug ?? fields.carrier
    case "record.originName":
      return fields.originName
    case "record.destinationName":
      return fields.destinationName
    case "record.proposalNumber":
      return fields.proposalNumber ?? fields.shortId ?? fields.quoteNumber
    case "record.dateSubmitted":
      return fields.dateSubmitted
    case "record.validUntilDisplay":
      return fields.validUntilDisplay
    case "record.routeBanner":
      return fields.routeBanner
    case "record.serviceLabel":
      return fields.serviceLabel
    case "record.originCountry":
      return fields.originCountry
    case "record.destinationCountry":
      return fields.destinationCountry
    case "record.description":
      return fields.description
    case "record.paymentTerms":
      return fields.paymentTerms
    case "record.insurance":
      return fields.insurance
    case "record.grandTotalDisplay":
      return fields.grandTotalDisplay
    default:
      return undefined
  }
}

export function resolveConnector(
  connector: DataConnector,
  input: {
    pack: PackCatalog
    record: BindableRecord
    letterhead: LetterheadFields
    row?: Record<string, unknown>
  }
): string {
  const currency =
    typeof input.record.fields.displayCurrency === "string"
      ? input.record.fields.displayCurrency
      : undefined
  let raw: unknown
  if (connector.group === "company") {
    raw = companyValue(connector.id, input.letterhead)
  } else if (connector.group === "record") {
    raw = recordValue(connector.id, input.record)
  } else if (
    connector.group === "row" &&
    connector.objectKey &&
    connector.fieldKey
  ) {
    const object = input.pack.objects.find(
      (item) => item.key === connector.objectKey
    )
    const field = object?.fields.find((item) => item.key === connector.fieldKey)
    raw =
      field && input.row
        ? rawFieldValue(input.row, field)
        : input.row && connector.fieldKey
          ? (input.row[connector.fieldKey] ??
            readPath(input.row.details, connector.fieldKey))
          : undefined
  } else if (connector.objectKey && connector.fieldKey) {
    const object = input.pack.objects.find(
      (item) => item.key === connector.objectKey
    )
    const field = object?.fields.find((item) => item.key === connector.fieldKey)
    const row = objectRow(input.record, connector.objectKey)
    raw = field ? rawFieldValue(row, field) : undefined
  }
  return formatConnectorValue(raw, connector.format, currency)
}

export function resolveConnectorId(
  connectorId: string | undefined,
  connectors: DataConnector[],
  input: {
    pack: PackCatalog
    record: BindableRecord
    letterhead: LetterheadFields
    row?: Record<string, unknown>
  },
  placeholder = "—"
): string {
  const connector = findConnector(connectors, connectorId)
  if (!connector) return placeholder
  const value = resolveConnector(connector, input)
  return value || placeholder
}
