import type { PackCatalog } from "@workspace/quotes-kernel"

import {
  DEFAULT_NODE_STYLE,
  type CanvasDocument,
  type CanvasNode,
  type DocumentPackKind,
  type SectionDocument,
} from "./canvas-types"
import { A4_PAGE } from "./types"

function node(
  partial: Omit<CanvasNode, "style" | "repeat" | "rotation"> & {
    style?: Partial<CanvasNode["style"]>
    repeat?: CanvasNode["repeat"]
    rotation?: number
  }
): CanvasNode {
  return {
    repeat: "none",
    rotation: 0,
    ...partial,
    style: { ...DEFAULT_NODE_STYLE, ...partial.style },
  }
}

export function seedSectionDocument(
  collectionKey: string,
  columns: Array<{ connectorId: string; label: string; w: number }>
): SectionDocument {
  const header: CanvasNode[] = columns.map((column, index) => {
    const x = columns.slice(0, index).reduce((sum, item) => sum + item.w, 0)
    return node({
      id: `header-${column.connectorId}`,
      kind: "text",
      page: 1,
      x,
      y: 1,
      w: column.w,
      h: 8,
      text: column.label,
      style: { fontWeight: 600, fontSize: 9, color: "#525252" },
    })
  })
  const row: CanvasNode[] = columns.map((column, index) => {
    const x = columns.slice(0, index).reduce((sum, item) => sum + item.w, 0)
    return node({
      id: `row-${column.connectorId}`,
      kind: "variable",
      page: 1,
      x,
      y: 1,
      w: column.w,
      h: 8,
      connectorId: column.connectorId,
      showLabel: false,
      format: column.connectorId.includes("Amount") ? "money" : "text",
      placeholder: "—",
      style: { fontSize: 10 },
    })
  })
  return {
    collectionKey,
    headerHeight: 10,
    rowHeight: 10,
    header,
    row,
  }
}

export function defaultSectionSeeds(
  packKind: DocumentPackKind,
  pack: PackCatalog
): Array<{ name: string; collectionKey: string; document: SectionDocument }> {
  if (packKind === "booking") {
    const cargo = pack.objects.find((item) => item.key === "cargo")
    return [
      {
        name: "Booking cargo",
        collectionKey: "cargo",
        document: seedSectionDocument("cargo", [
          {
            connectorId: "row.cargo.containerTypes",
            label:
              cargo?.fields.find((f) => f.key === "containerTypes")?.label ??
              "Containers",
            w: 50,
          },
          {
            connectorId: "row.cargo.qty",
            label: "Qty",
            w: 24,
          },
          {
            connectorId: "row.cargo.weight",
            label: "Weight",
            w: 30,
          },
          {
            connectorId: "row.cargo.cargoDescription",
            label: "Description",
            w: 78,
          },
        ]),
      },
      {
        name: "Carrier fields",
        collectionKey: "carrier",
        document: seedSectionDocument("carrier", [
          {
            connectorId: "row.carrier.extras",
            label: "Carrier fields",
            w: 182,
          },
        ]),
      },
    ]
  }

  return [
    {
      name: "Charge lines",
      collectionKey: "charge",
      document: seedSectionDocument("charge", [
        { connectorId: "row.charge.name", label: "Charge", w: 90 },
        { connectorId: "row.charge.quantity", label: "Qty", w: 24 },
        { connectorId: "row.charge.sellAmount", label: "Amount", w: 40 },
        { connectorId: "row.charge.currency", label: "Currency", w: 28 },
      ]),
    },
    {
      name: "Cargo",
      collectionKey: "cargo",
      document: seedSectionDocument("cargo", [
        { connectorId: "row.cargo.cargoType", label: "Type", w: 50 },
        { connectorId: "row.cargo.pieces", label: "Pieces", w: 30 },
        { connectorId: "row.cargo.weightKg", label: "Weight", w: 40 },
        { connectorId: "row.cargo.volumeCbm", label: "Volume", w: 40 },
      ]),
    },
    {
      name: "Equipment",
      collectionKey: "equipment",
      document: seedSectionDocument("equipment", [
        { connectorId: "row.equipment.containerType", label: "Type", w: 60 },
        { connectorId: "row.equipment.containerQty", label: "Qty", w: 30 },
        { connectorId: "row.equipment.freeDays", label: "Free days", w: 40 },
      ]),
    },
    {
      name: "Routing",
      collectionKey: "routing",
      document: seedSectionDocument("routing", [
        { connectorId: "row.routing.mode", label: "Mode", w: 30 },
        { connectorId: "row.routing.origin", label: "Origin", w: 76 },
        { connectorId: "row.routing.destination", label: "Destination", w: 76 },
      ]),
    },
  ]
}

export function missingDefaultSectionSeeds(
  existing: Array<{ collectionKey: string }>,
  packKind: DocumentPackKind,
  pack: PackCatalog
) {
  const keys = new Set(existing.map((item) => item.collectionKey))
  return defaultSectionSeeds(packKind, pack).filter(
    (seed) => !keys.has(seed.collectionKey)
  )
}

export function seedQuoteCanvasDocument(
  sectionIds: Record<string, string>
): CanvasDocument {
  return {
    page: A4_PAGE,
    layout: "canvas",
    nodes: [
      node({
        id: "logo",
        kind: "image",
        page: 1,
        x: 14,
        y: 10,
        w: 22,
        h: 16,
        imageSource: "company_logo",
        repeat: "every-page",
      }),
      node({
        id: "company-name",
        kind: "variable",
        page: 1,
        x: 40,
        y: 10,
        w: 90,
        h: 8,
        connectorId: "company.name",
        showLabel: false,
        repeat: "every-page",
        style: { fontSize: 14, fontWeight: 700 },
      }),
      node({
        id: "company-address",
        kind: "variable",
        page: 1,
        x: 40,
        y: 18,
        w: 90,
        h: 10,
        connectorId: "company.address",
        showLabel: false,
        repeat: "every-page",
        style: { fontSize: 9, color: "#525252" },
      }),
      node({
        id: "title",
        kind: "text",
        page: 1,
        x: 14,
        y: 34,
        w: 80,
        h: 10,
        text: "Proposal",
        style: { fontSize: 18, fontWeight: 700 },
      }),
      node({
        id: "quote-number",
        kind: "variable",
        page: 1,
        x: 120,
        y: 34,
        w: 76,
        h: 8,
        connectorId: "record.quoteNumber",
        showLabel: true,
        style: { align: "right" },
      }),
      node({
        id: "customer",
        kind: "variable",
        page: 1,
        x: 14,
        y: 48,
        w: 90,
        h: 8,
        connectorId: "record.customerName",
        showLabel: true,
      }),
      node({
        id: "valid",
        kind: "variable",
        page: 1,
        x: 110,
        y: 48,
        w: 86,
        h: 8,
        connectorId: "record.validTo",
        showLabel: true,
        format: "date",
      }),
      node({
        id: "commodity",
        kind: "variable",
        page: 1,
        x: 14,
        y: 60,
        w: 90,
        h: 8,
        connectorId: "pack.quote.commodity",
        showLabel: true,
      }),
      node({
        id: "incoterm",
        kind: "variable",
        page: 1,
        x: 110,
        y: 60,
        w: 86,
        h: 8,
        connectorId: "pack.quote.incoterm",
        showLabel: true,
      }),
      node({
        id: "routing-section",
        kind: "section",
        page: 1,
        x: 14,
        y: 74,
        w: 182,
        h: 30,
        sectionId: sectionIds.routing,
      }),
      node({
        id: "equipment-section",
        kind: "section",
        page: 1,
        x: 14,
        y: 108,
        w: 182,
        h: 30,
        sectionId: sectionIds.equipment,
      }),
      node({
        id: "cargo-section",
        kind: "section",
        page: 1,
        x: 14,
        y: 142,
        w: 182,
        h: 30,
        sectionId: sectionIds.cargo,
      }),
      node({
        id: "charge-section",
        kind: "section",
        page: 1,
        x: 14,
        y: 176,
        w: 182,
        h: 50,
        sectionId: sectionIds.charge,
      }),
      node({
        id: "total",
        kind: "variable",
        page: 1,
        x: 110,
        y: 232,
        w: 86,
        h: 10,
        connectorId: "record.totalSellAmount",
        showLabel: true,
        format: "money",
        style: { fontSize: 13, fontWeight: 700, align: "right" },
      }),
      node({
        id: "footer-site",
        kind: "variable",
        page: 1,
        x: 14,
        y: 280,
        w: 90,
        h: 8,
        connectorId: "company.website",
        showLabel: false,
        repeat: "every-page",
        style: { fontSize: 9, color: "#525252" },
      }),
    ],
  }
}

export function seedBookingCanvasDocument(
  sectionIds: Record<string, string>
): CanvasDocument {
  return {
    page: A4_PAGE,
    layout: "canvas",
    nodes: [
      node({
        id: "logo",
        kind: "image",
        page: 1,
        x: 14,
        y: 10,
        w: 22,
        h: 16,
        imageSource: "company_logo",
        repeat: "every-page",
      }),
      node({
        id: "company-name",
        kind: "variable",
        page: 1,
        x: 40,
        y: 12,
        w: 100,
        h: 8,
        connectorId: "company.name",
        showLabel: false,
        repeat: "every-page",
        style: { fontSize: 14, fontWeight: 700 },
      }),
      node({
        id: "title",
        kind: "text",
        page: 1,
        x: 14,
        y: 34,
        w: 120,
        h: 10,
        text: "Booking confirmation",
        style: { fontSize: 18, fontWeight: 700 },
      }),
      node({
        id: "booking-id",
        kind: "variable",
        page: 1,
        x: 14,
        y: 50,
        w: 90,
        h: 8,
        connectorId: "record.bookingId",
        showLabel: true,
      }),
      node({
        id: "status",
        kind: "variable",
        page: 1,
        x: 110,
        y: 50,
        w: 86,
        h: 8,
        connectorId: "record.status",
        showLabel: true,
      }),
      node({
        id: "customer",
        kind: "variable",
        page: 1,
        x: 14,
        y: 62,
        w: 90,
        h: 8,
        connectorId: "record.customerName",
        showLabel: true,
      }),
      node({
        id: "carrier",
        kind: "variable",
        page: 1,
        x: 110,
        y: 62,
        w: 86,
        h: 8,
        connectorId: "record.carrier",
        showLabel: true,
      }),
      node({
        id: "origin",
        kind: "variable",
        page: 1,
        x: 14,
        y: 74,
        w: 90,
        h: 8,
        connectorId: "record.originName",
        showLabel: true,
      }),
      node({
        id: "destination",
        kind: "variable",
        page: 1,
        x: 110,
        y: 74,
        w: 86,
        h: 8,
        connectorId: "record.destinationName",
        showLabel: true,
      }),
      node({
        id: "party",
        kind: "variable",
        page: 1,
        x: 14,
        y: 90,
        w: 182,
        h: 8,
        connectorId: "pack.cargo.bookingParty",
        showLabel: true,
      }),
      node({
        id: "shipper",
        kind: "variable",
        page: 1,
        x: 14,
        y: 102,
        w: 182,
        h: 8,
        connectorId: "pack.cargo.shipper",
        showLabel: true,
      }),
      node({
        id: "cargo-section",
        kind: "section",
        page: 1,
        x: 14,
        y: 118,
        w: 182,
        h: 40,
        sectionId: sectionIds.cargo,
      }),
    ],
  }
}
