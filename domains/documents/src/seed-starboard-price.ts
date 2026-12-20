import {
  DEFAULT_NODE_STYLE,
  type CanvasNode,
  type SectionDocument,
} from "./canvas-types"

const INK = "#1f2933"
const MUTED = "#4b5563"
const LINE = "#c5c9d1"
const BANNER = "#3e4c5e"
const WIDTH = 182
const DIVIDER = 124

function node(
  partial: Omit<CanvasNode, "style" | "repeat" | "rotation"> & {
    style?: Partial<CanvasNode["style"]>
  }
): CanvasNode {
  return {
    repeat: "none",
    rotation: 0,
    ...partial,
    style: { ...DEFAULT_NODE_STYLE, ...partial.style },
  }
}

function value(
  id: string,
  x: number,
  y: number,
  w: number,
  connectorId: string,
  extras: {
    h?: number
    style?: Partial<CanvasNode["style"]>
  } = {}
): CanvasNode {
  return node({
    id,
    kind: "variable",
    page: 1,
    x,
    y,
    w,
    h: extras.h ?? 6,
    connectorId,
    showLabel: false,
    placeholder: "-",
    style: { fontSize: 9, color: INK, ...extras.style },
  })
}

function text(
  id: string,
  x: number,
  y: number,
  w: number,
  label: string
): CanvasNode {
  return node({
    id,
    kind: "text",
    page: 1,
    x,
    y,
    w,
    h: 5,
    text: label,
    style: { fontSize: 8, color: MUTED },
  })
}

function rule(
  id: string,
  x: number,
  y: number,
  w: number,
  h: number
): CanvasNode {
  return node({
    id,
    kind: "shape",
    page: 1,
    x,
    y,
    w,
    h,
    shape: "rect",
    style: { fill: LINE, stroke: LINE, strokeWidth: 0 },
  })
}

export function seedStarboardPriceSection(): SectionDocument {
  return {
    collectionKey: "price",
    headerHeight: 0,
    rowHeight: 70,
    header: [],
    row: [
      node({
        id: "price-banner",
        kind: "shape",
        page: 1,
        x: 0,
        y: 0,
        w: WIDTH,
        h: 8,
        shape: "rect",
        style: {
          fill: BANNER,
          stroke: BANNER,
          strokeWidth: 0,
          radius: 1.4,
        },
      }),
      value("price-title", 3, 1.4, WIDTH - 6, "row.price.title", {
        style: { fontSize: 9, fontWeight: 700, color: "#ffffff" },
      }),
      node({
        id: "price-body",
        kind: "shape",
        page: 1,
        x: 0,
        y: 9.5,
        w: WIDTH,
        h: 58,
        shape: "rect",
        style: {
          fill: "transparent",
          stroke: LINE,
          strokeWidth: 1,
          radius: 1.2,
        },
      }),
      rule("price-divider", DIVIDER, 11, 0.3, 48),
      value("price-freight-name", 3, 12, 116, "row.price.freightName", {
        style: { fontSize: 10, fontWeight: 700 },
      }),
      value("price-freight-amount", 128, 12, 50, "row.price.freightAmount", {
        style: { fontSize: 10, fontWeight: 700, align: "right" },
      }),
      value("price-carrier", 3, 19, 116, "row.price.carrier", {
        style: { fontSize: 8, color: MUTED },
      }),
      text("price-transit-label", 3, 25, 22, "Transit Time:"),
      value("price-transit", 25, 25, 40, "row.price.transit", {
        h: 5,
        style: { fontSize: 8, color: MUTED },
      }),
      text("price-route-label", 3, 30.5, 12, "Route:"),
      value("price-route", 15, 30.5, 104, "row.price.route", {
        h: 5,
        style: { fontSize: 8, color: MUTED },
      }),
      text("price-expiry-label", 3, 36.5, 22, "Expiry Date:"),
      value("price-expiry", 25, 36.5, 40, "row.price.expiry", {
        h: 5,
        style: { fontSize: 8, color: MUTED },
      }),
      value("price-extra-names", 3, 42.5, 116, "row.price.extraNames", {
        h: 16,
        style: { fontSize: 9 },
      }),
      value("price-extra-amounts", 128, 42.5, 50, "row.price.extraAmounts", {
        h: 16,
        style: { fontSize: 9, fontWeight: 700, align: "right" },
      }),
      rule("price-subtotal-rule", 0, 59.5, WIDTH, 0.3),
      value("price-subtotal-label", 3, 61, 116, "row.price.subtotalLabel", {
        style: { fontSize: 10, fontWeight: 700 },
      }),
      value("price-subtotal", 128, 61, 50, "row.price.subtotal", {
        style: { fontSize: 10, fontWeight: 700, align: "right" },
      }),
    ],
  }
}
