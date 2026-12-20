import type { CanvasNode } from "./canvas-types"

export const DOCUMENT_BLOCK_KINDS = [
  "chrome",
  "object",
  "collection",
  "text",
] as const

export type DocumentBlockKind = (typeof DOCUMENT_BLOCK_KINDS)[number]

export type DocumentBlockRepeat = "none" | "every-page"

export type DocumentChromeRole = "header" | "footer"

export type DocumentPage = {
  widthMm: 210
  heightMm: 297
}

export type DocumentBlock = {
  id: string
  kind: DocumentBlockKind
  objectKey?: string
  fieldKeys?: string[]
  page: number
  x: number
  y: number
  w: number
  h: number
  repeat: DocumentBlockRepeat
  text?: string
  chrome?: DocumentChromeRole
  role?: string
}

export type DocumentLayout = "canvas" | "proposal"

export type TemplateDocument = {
  page: DocumentPage
  blocks: DocumentBlock[]
  layout?: DocumentLayout
  terms?: string
  nodes?: CanvasNode[]
}

export type DocumentTemplate = {
  id: string
  orgId: string
  packKind: "quote" | "booking"
  packId: string
  name: string
  isDefault: boolean
  document: TemplateDocument
  createdAt: string
  updatedAt: string
}

export type BindableRecord = {
  fields: Record<string, unknown>
  collections: Record<string, Array<Record<string, unknown>>>
}

export type LetterheadFields = {
  name: string
  legalName: string
  website: string
  phone: string
  addressLine1: string
  addressLine2: string
  zip: string
  city: string
  state: string
  country: string
  logoUrl: string | null
}

export const A4_PAGE: DocumentPage = { widthMm: 210, heightMm: 297 }

export const SNAP_MM = 2

export function snapMm(value: number): number {
  return Math.round(value / SNAP_MM) * SNAP_MM
}

export function emptyDocument(): TemplateDocument {
  return { page: A4_PAGE, layout: "canvas", blocks: [], nodes: [] }
}
