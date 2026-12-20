import {
  DEFAULT_NODE_STYLE,
  type CanvasDocument,
  type CanvasNode,
  type SectionDocument,
} from "./canvas-types"
import { DEFAULT_PROPOSAL_TERMS } from "./proposal-terms"
import { seedStarboardPriceSection } from "./seed-starboard-price"
import { A4_PAGE } from "./types"

const INK = "#1f2933"
const MUTED = "#4b5563"
const LINE = "#c5c9d1"
const HEADER = "#f3f4f6"
const BANNER = "#3e4c5e"
const LEFT = 14
const WIDTH = 182

function node(
  partial: Omit<CanvasNode, "style" | "repeat" | "rotation"> & {
    style?: Partial<CanvasNode["style"]>
    repeat?: CanvasNode["repeat"]
  }
): CanvasNode {
  return {
    repeat: "none",
    rotation: 0,
    ...partial,
    style: { ...DEFAULT_NODE_STYLE, ...partial.style },
  }
}

function box(
  id: string,
  page: number,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
  radius = 0
): CanvasNode {
  return node({
    id,
    kind: "shape",
    page,
    x,
    y,
    w,
    h,
    shape: "rect",
    style: {
      fill,
      stroke: LINE,
      strokeWidth: 1,
      radius,
      radiusTopLeft: radius,
      radiusTopRight: radius,
      radiusBottomRight: radius,
      radiusBottomLeft: radius,
    },
  })
}

function label(
  id: string,
  page: number,
  x: number,
  y: number,
  w: number,
  text: string,
  extras: Partial<CanvasNode["style"]> = {}
): CanvasNode {
  return node({
    id,
    kind: "text",
    page,
    x,
    y,
    w,
    h: 6,
    text,
    style: { fontSize: 9, fontWeight: 700, color: INK, ...extras },
  })
}

function value(
  id: string,
  page: number,
  x: number,
  y: number,
  w: number,
  connectorId: string,
  extras: {
    h?: number
    format?: CanvasNode["format"]
    style?: Partial<CanvasNode["style"]>
  } = {}
): CanvasNode {
  return node({
    id,
    kind: "variable",
    page,
    x,
    y,
    w,
    h: extras.h ?? 6,
    connectorId,
    showLabel: false,
    placeholder: "-",
    format: extras.format,
    style: { fontSize: 9, color: INK, ...extras.style },
  })
}

function rule(id: string, page: number, y: number): CanvasNode {
  return node({
    id,
    kind: "shape",
    page,
    x: LEFT,
    y,
    w: WIDTH,
    h: 0.4,
    shape: "line",
    style: { stroke: LINE, strokeWidth: 1 },
  })
}

function banner(
  id: string,
  page: number,
  y: number,
  textNode: CanvasNode
): CanvasNode[] {
  return [
    node({
      id,
      kind: "shape",
      page,
      x: LEFT,
      y,
      w: WIDTH,
      h: 9,
      shape: "rect",
      style: {
        fill: BANNER,
        stroke: BANNER,
        strokeWidth: 0,
        radius: 1.4,
        radiusTopLeft: 1.4,
        radiusTopRight: 1.4,
        radiusBottomRight: 1.4,
        radiusBottomLeft: 1.4,
      },
    }),
    textNode,
  ]
}

function fieldTable(
  prefix: string,
  page: number,
  y: number,
  columns: Array<{
    label: string
    connectorId: string
    format?: CanvasNode["format"]
  }>
): CanvasNode[] {
  const w = WIDTH / columns.length
  const nodes: CanvasNode[] = []
  columns.forEach((column, index) => {
    const x = LEFT + index * w
    nodes.push(box(`${prefix}-h-${index}`, page, x, y, w, 7, HEADER))
    nodes.push(box(`${prefix}-v-${index}`, page, x, y + 7, w, 8, "transparent"))
    nodes.push(
      label(`${prefix}-l-${index}`, page, x + 2, y + 1.2, w - 4, column.label)
    )
    nodes.push(
      value(
        `${prefix}-d-${index}`,
        page,
        x + 2,
        y + 8.2,
        w - 4,
        column.connectorId,
        {
          format: column.format,
        }
      )
    )
  })
  return nodes
}

function termsText(): string {
  return DEFAULT_PROPOSAL_TERMS.split("\n")
    .map((line) => `• ${line}`)
    .join("\n")
}

export function seedStarboardProposalSections(): {
  equipment: SectionDocument
  price: SectionDocument
} {
  return {
    equipment: {
      collectionKey: "proposalEquipment",
      headerHeight: 8,
      rowHeight: 8,
      header: [
        box("eq-h-type", 1, 0, 0, 120, 8, HEADER),
        box("eq-h-qty", 1, 120, 0, 62, 8, HEADER),
        label("eq-h-type-label", 1, 2, 1.4, 116, "Container/Cargo Type"),
        label("eq-h-qty-label", 1, 122, 1.4, 58, "Quantity"),
      ],
      row: [
        box("eq-r-type", 1, 0, 0, 120, 8, "transparent"),
        box("eq-r-qty", 1, 120, 0, 62, 8, "transparent"),
        value(
          "eq-r-type-value",
          1,
          2,
          1.4,
          116,
          "row.proposalEquipment.containerType"
        ),
        value(
          "eq-r-qty-value",
          1,
          122,
          1.4,
          58,
          "row.proposalEquipment.quantity"
        ),
      ],
    },
    price: seedStarboardPriceSection(),
  }
}

export function seedStarboardProposalDocument(sectionIds: {
  equipment: string
  price: string
}): CanvasDocument {
  const terms = termsText()

  return {
    page: A4_PAGE,
    layout: "canvas",
    nodes: [
      node({
        id: "logo",
        kind: "image",
        page: 1,
        x: LEFT,
        y: 10,
        w: 18,
        h: 14,
        imageSource: "company_logo",
      }),
      value("company-name", 1, 34, 12, 70, "company.name", {
        h: 10,
        style: { fontSize: 16, fontWeight: 700, color: INK },
      }),
      {
        ...value("company-address", 1, 108, 9, 88, "company.address", {
          h: 10,
          style: { fontSize: 8, align: "right", color: INK },
        }),
        placeholder: "",
      },
      {
        ...value("company-phone", 1, 108, 19, 88, "company.phone", {
          h: 5,
          style: { fontSize: 8, align: "right" },
        }),
        placeholder: "",
      },
      rule("rule-letterhead", 1, 27),
      label("title", 1, LEFT, 31, 80, "Proposal", {
        fontSize: 18,
        fontWeight: 700,
      }),
      rule("rule-title", 1, 42),
      ...fieldTable("quote", 1, 46, [
        { label: "Quote Number", connectorId: "record.proposalNumber" },
        { label: "Prepared For", connectorId: "record.customerName" },
      ]),
      ...fieldTable("dates", 1, 64, [
        { label: "Date Submitted", connectorId: "record.dateSubmitted" },
        { label: "Valid Until", connectorId: "record.validUntilDisplay" },
        { label: "Contact Email", connectorId: "record.customerEmail" },
      ]),
      ...banner(
        "route-banner",
        1,
        84,
        value("route-banner-text", 1, 17, 85.6, 170, "record.routeBanner", {
          style: { fontSize: 11, fontWeight: 700, color: "#ffffff" },
        })
      ),
      label("details-title", 1, LEFT, 98, 80, "Quote Details", {
        fontSize: 13,
        fontWeight: 700,
      }),
      rule("rule-details", 1, 108),
      ...fieldTable("mode", 1, 112, [
        { label: "Mode of Transport", connectorId: "record.serviceLabel" },
        { label: "Freight Term", connectorId: "pack.quote.incoterm" },
        { label: "Type of Service", connectorId: "record.serviceLabel" },
      ]),
      ...fieldTable("goods", 1, 130, [
        { label: "Commodity", connectorId: "pack.quote.commodity" },
        { label: "Description of Goods", connectorId: "record.description" },
      ]),
      node({
        id: "equipment-section",
        kind: "section",
        page: 1,
        x: LEFT,
        y: 148,
        w: WIDTH,
        h: 32,
        sectionId: sectionIds.equipment,
      }),
      ...fieldTable("countries", 1, 184, [
        { label: "Origin Country", connectorId: "record.originCountry" },
        {
          label: "Destination Country",
          connectorId: "record.destinationCountry",
        },
        { label: "Payment Terms", connectorId: "record.paymentTerms" },
        { label: "Insurance", connectorId: "record.insurance" },
      ]),
      label("price-title", 2, LEFT, 14, 80, "Price Details", {
        fontSize: 13,
        fontWeight: 700,
      }),
      rule("rule-price", 2, 24),
      node({
        id: "price-section",
        kind: "section",
        page: 2,
        x: LEFT,
        y: 28,
        w: WIDTH,
        h: 210,
        sectionId: sectionIds.price,
      }),
      rule("rule-total", 2, 242),
      label("grand-label", 2, LEFT, 246, 70, "Grand Total", {
        fontSize: 12,
        fontWeight: 700,
      }),
      value("grand-total", 2, 110, 246, 86, "record.grandTotalDisplay", {
        h: 8,
        style: { fontSize: 12, fontWeight: 700, align: "right" },
      }),
      ...banner(
        "terms-banner",
        3,
        14,
        label(
          "terms-banner-text",
          3,
          17,
          15.6,
          170,
          "Quote Inclusions/Exclusions",
          {
            fontSize: 11,
            fontWeight: 700,
            color: "#ffffff",
          }
        )
      ),
      label("terms-heading", 3, LEFT, 28, 80, "Terms & Conditions:", {
        fontSize: 10,
        fontWeight: 700,
      }),
      node({
        id: "terms-body",
        kind: "text",
        page: 4,
        x: LEFT,
        y: 14,
        w: WIDTH,
        h: 232,
        text: terms,
        style: { fontSize: 8, color: INK },
      }),
      node({
        id: "terms-footer",
        kind: "text",
        page: 4,
        x: LEFT,
        y: 252,
        w: WIDTH,
        h: 8,
        text: "Subject to Starboard Systems Standard Trading Conditions",
        style: { fontSize: 8, align: "center", color: MUTED },
      }),
    ],
  }
}
