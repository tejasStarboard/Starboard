import type { PaletteItem } from "./palette"
import type { DocumentBlock, TemplateDocument } from "./types"
import { A4_PAGE } from "./types"
import { DEFAULT_PROPOSAL_TERMS } from "./proposal-terms"

export const PROPOSAL_BLOCK_ROLES = [
  "title",
  "quote-meta",
  "route",
  "quote-details",
  "equipment",
  "lane-meta",
  "price-details",
  "price-card",
  "grand-total",
  "inclusions",
  "terms",
] as const

export type ProposalBlockRole = (typeof PROPOSAL_BLOCK_ROLES)[number]

export const PROPOSAL_ROLE_FIELDS: Record<
  string,
  Array<{ key: string; label: string }>
> = {
  "quote-meta": [
    { key: "quoteNumber", label: "Quote Number" },
    { key: "preparedFor", label: "Prepared For" },
    { key: "dateSubmitted", label: "Date Submitted" },
    { key: "validUntil", label: "Valid Until" },
    { key: "contactEmail", label: "Contact Email" },
  ],
  "quote-details": [
    { key: "mode", label: "Mode of Transport" },
    { key: "freightTerm", label: "Freight Term" },
    { key: "serviceType", label: "Type of Service" },
    { key: "commodity", label: "Commodity" },
    { key: "description", label: "Description of Goods" },
  ],
  "lane-meta": [
    { key: "originCountry", label: "Origin Country" },
    { key: "destinationCountry", label: "Destination Country" },
    { key: "paymentTerms", label: "Payment Terms" },
    { key: "insurance", label: "Insurance" },
  ],
}

function block(
  partial: Omit<DocumentBlock, "page" | "repeat"> & {
    page?: number
    repeat?: DocumentBlock["repeat"]
  }
): DocumentBlock {
  return {
    page: partial.page ?? 1,
    repeat: partial.repeat ?? "none",
    ...partial,
  }
}

export function isProposalRole(
  role: string | undefined
): role is ProposalBlockRole {
  return Boolean(
    role && (PROPOSAL_BLOCK_ROLES as readonly string[]).includes(role)
  )
}

export function seedProposalBlocks(): DocumentBlock[] {
  return [
    block({
      id: "header",
      kind: "chrome",
      chrome: "header",
      x: 10,
      y: 8,
      w: 190,
      h: 32,
      repeat: "every-page",
    }),
    block({
      id: "title",
      kind: "text",
      role: "title",
      text: "Proposal",
      x: 14,
      y: 40,
      w: 182,
      h: 12,
    }),
    block({
      id: "quote-meta",
      kind: "object",
      role: "quote-meta",
      fieldKeys: PROPOSAL_ROLE_FIELDS["quote-meta"].map((field) => field.key),
      x: 14,
      y: 54,
      w: 182,
      h: 38,
    }),
    block({
      id: "route",
      kind: "text",
      role: "route",
      x: 14,
      y: 94,
      w: 182,
      h: 12,
    }),
    block({
      id: "quote-details",
      kind: "object",
      role: "quote-details",
      fieldKeys: PROPOSAL_ROLE_FIELDS["quote-details"].map(
        (field) => field.key
      ),
      x: 14,
      y: 110,
      w: 182,
      h: 50,
    }),
    block({
      id: "equipment",
      kind: "collection",
      role: "equipment",
      x: 14,
      y: 162,
      w: 182,
      h: 36,
    }),
    block({
      id: "lane-meta",
      kind: "object",
      role: "lane-meta",
      fieldKeys: PROPOSAL_ROLE_FIELDS["lane-meta"].map((field) => field.key),
      x: 14,
      y: 200,
      w: 182,
      h: 28,
    }),
    block({
      id: "price-details",
      kind: "text",
      role: "price-details",
      text: "Price Details",
      page: 2,
      x: 14,
      y: 40,
      w: 182,
      h: 12,
    }),
    block({
      id: "grand-total",
      kind: "text",
      role: "grand-total",
      page: 2,
      x: 14,
      y: 248,
      w: 182,
      h: 12,
    }),
    block({
      id: "inclusions",
      kind: "text",
      role: "inclusions",
      text: "Quote Inclusions/Exclusions",
      page: 2,
      x: 14,
      y: 264,
      w: 182,
      h: 18,
    }),
    block({
      id: "terms",
      kind: "text",
      role: "terms",
      page: 3,
      x: 14,
      y: 40,
      w: 182,
      h: 230,
    }),
  ]
}

export function seedProposalDocument(): TemplateDocument {
  return {
    page: A4_PAGE,
    layout: "proposal",
    terms: DEFAULT_PROPOSAL_TERMS,
    blocks: seedProposalBlocks(),
  }
}

export function withProposalBlocks(
  document: TemplateDocument
): TemplateDocument {
  if (document.layout !== "proposal") return document
  if (document.blocks.some((item) => isProposalRole(item.role))) return document
  return {
    ...document,
    terms: document.terms?.trim() || DEFAULT_PROPOSAL_TERMS,
    blocks: [...seedProposalBlocks(), ...document.blocks],
  }
}

export function priceCardBlock(
  index: number,
  page: number,
  y: number
): DocumentBlock {
  return block({
    id: `price-card-${index}`,
    kind: "collection",
    role: "price-card",
    text: String(index),
    page,
    x: 14,
    y,
    w: 182,
    h: 70,
  })
}

export function syncProposalCards(
  blocks: DocumentBlock[],
  cardCount: number
): DocumentBlock[] {
  const kept = blocks.filter((item) => {
    if (item.role !== "price-card") return true
    const index = Number(item.text ?? "0")
    return Number.isFinite(index) && index < cardCount
  })
  return expandProposalBlocks(kept, cardCount)
}

export function expandProposalBlocks(
  blocks: DocumentBlock[],
  cardCount: number
): DocumentBlock[] {
  if (cardCount <= 0) return blocks
  const existing = new Set(
    blocks
      .filter((item) => item.role === "price-card")
      .map((item) => Number(item.text ?? "0"))
  )
  const heading = blocks.find((item) => item.role === "price-details")
  const firstPage = heading?.page ?? 2
  const startY = (heading?.y ?? 40) + (heading?.h ?? 12) + 4
  const cardsPerPage = 2
  const cards = Array.from({ length: cardCount }, (_, index) => index)
    .filter((index) => !existing.has(index))
    .map((index) =>
      priceCardBlock(
        index,
        firstPage + Math.floor(index / cardsPerPage),
        startY + (index % cardsPerPage) * 74
      )
    )
  if (cards.length === 0) return blocks
  const lastPricePage =
    firstPage + Math.floor(Math.max(cardCount - 1, 0) / cardsPerPage)
  const lastSlot = (cardCount - 1) % cardsPerPage
  const totalsY = startY + (lastSlot + 1) * 74 + 4
  return [
    ...blocks.map((item) => {
      if (item.role === "grand-total") {
        return { ...item, page: lastPricePage, y: Math.min(248, totalsY) }
      }
      if (item.role === "inclusions") {
        return { ...item, page: lastPricePage, y: Math.min(266, totalsY + 16) }
      }
      if (item.role === "terms") {
        return { ...item, page: Math.max(item.page, lastPricePage + 1) }
      }
      return item
    }),
    ...cards,
  ]
}

export function proposalPalette(): PaletteItem[] {
  return [
    { id: "role-title", kind: "text", label: "Proposal title", role: "title" },
    {
      id: "role-quote-meta",
      kind: "object",
      label: "Quote meta",
      role: "quote-meta",
      fieldKeys: PROPOSAL_ROLE_FIELDS["quote-meta"].map((field) => field.key),
    },
    { id: "role-route", kind: "text", label: "Route banner", role: "route" },
    {
      id: "role-quote-details",
      kind: "object",
      label: "Quote details",
      role: "quote-details",
      fieldKeys: PROPOSAL_ROLE_FIELDS["quote-details"].map(
        (field) => field.key
      ),
    },
    {
      id: "role-equipment",
      kind: "collection",
      label: "Equipment",
      role: "equipment",
    },
    {
      id: "role-lane-meta",
      kind: "object",
      label: "Lane details",
      role: "lane-meta",
      fieldKeys: PROPOSAL_ROLE_FIELDS["lane-meta"].map((field) => field.key),
    },
    {
      id: "role-price-details",
      kind: "text",
      label: "Price details",
      role: "price-details",
    },
    {
      id: "role-price-card",
      kind: "collection",
      label: "Price card",
      role: "price-card",
    },
    {
      id: "role-grand-total",
      kind: "text",
      label: "Grand total",
      role: "grand-total",
    },
    { id: "role-terms", kind: "text", label: "Terms", role: "terms" },
  ]
}

export function proposalBlockSize(role: string | undefined): {
  w: number
  h: number
} {
  if (role === "title" || role === "route" || role === "price-details") {
    return { w: 182, h: 12 }
  }
  if (role === "quote-meta") return { w: 182, h: 38 }
  if (role === "quote-details") return { w: 182, h: 50 }
  if (role === "equipment") return { w: 182, h: 36 }
  if (role === "lane-meta") return { w: 182, h: 28 }
  if (role === "price-card") return { w: 182, h: 70 }
  if (role === "grand-total") return { w: 182, h: 12 }
  if (role === "inclusions") return { w: 182, h: 18 }
  if (role === "terms") return { w: 182, h: 120 }
  return { w: 80, h: 24 }
}
