/** Industry pack identifier. Starboard ships `freight`; later packs add their own id. */
export type PackId = string

export type QuotePackContract = {
  id: PackId
  label: string
}

/** JSON object stored on quote, lane, leg, and cargo `details`. */
export type PackDetails = Record<string, unknown>

export function isPackDetails(value: unknown): value is PackDetails {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export const PACK_FIELD_TYPES = [
  "text",
  "number",
  "boolean",
  "select",
  "date",
] as const

export type PackFieldType = (typeof PACK_FIELD_TYPES)[number]

export const PACK_LAYOUT_KINDS = ["desk", "pdf"] as const

export type PackLayoutKind = (typeof PACK_LAYOUT_KINDS)[number]

export type PackFieldCatalog = {
  key: string
  label: string
  fieldType: PackFieldType
  required: boolean
  filterable: boolean
  hidden: boolean
  sortOrder: number
  details: PackDetails
}

export type PackObjectCatalog = {
  key: string
  label: string
  sortOrder: number
  details: PackDetails
  fields: PackFieldCatalog[]
}

export type PackLayoutCatalog = {
  key: string
  kind: PackLayoutKind
  details: PackDetails
}

export type PackCatalog = {
  id: PackId
  label: string
  version: number
  details: PackDetails
  objects: PackObjectCatalog[]
  layouts: PackLayoutCatalog[]
}

export type InstalledPackSummary = {
  id: PackId
  label: string
  isDefault: boolean
}
