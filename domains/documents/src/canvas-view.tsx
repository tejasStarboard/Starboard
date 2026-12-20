import type { CSSProperties, ReactNode } from "react"
import type { PackCatalog } from "@workspace/quotes-kernel"

import { resolveConnectorId } from "./bind"
import { layoutCanvasPages, type LaidOutNode } from "./canvas-layout"
import type {
  CanvasDocument,
  CanvasNode,
  DocumentPackKind,
  DocumentSection,
  SectionDocument,
} from "./canvas-types"
import { resolvedNodeStyle } from "./canvas-types"
import { CanvasShapeView } from "./canvas-shape"
import { connectorCatalog, rowConnectors } from "./connectors"
import type { BindableRecord, LetterheadFields } from "./types"

const PAGE_STYLE: CSSProperties = {
  position: "relative",
  boxSizing: "border-box",
  width: "210mm",
  minHeight: "297mm",
  margin: "0 auto 24px",
  background: "#fff",
  color: "#111",
  boxShadow: "0 10px 30px rgba(15, 23, 42, 0.12)",
}

function nodeBox(node: CanvasNode): CSSProperties {
  const style = resolvedNodeStyle(node.style)
  return {
    position: "absolute",
    left: `${node.x}mm`,
    top: `${node.y}mm`,
    width: `${node.w}mm`,
    height: `${node.h}mm`,
    overflow: "hidden",
    fontFamily: style.fontFamily,
    fontSize: `${style.fontSize}px`,
    fontWeight: style.fontWeight,
    color: style.color,
    textAlign: style.align,
    whiteSpace: "pre-wrap",
    lineHeight: 1.35,
    background: style.fill,
    opacity: Math.min(Math.max(style.opacity, 0), 100) / 100,
    transform:
      [
        node.rotation ? `rotate(${node.rotation}deg)` : "",
        node.flipX ? "scaleX(-1)" : "",
        node.flipY ? "scaleY(-1)" : "",
      ]
        .filter(Boolean)
        .join(" ") || undefined,
    transformOrigin: "center center",
    mixBlendMode: style.blendMode === "normal" ? undefined : style.blendMode,
    border:
      style.strokeWidth > 0
        ? `${style.strokeWidth}px ${style.strokeStyle} ${style.stroke}`
        : undefined,
    borderRadius: `${style.radius}px`,
  }
}

function imageSrc(
  node: CanvasNode,
  letterhead: LetterheadFields
): string | null {
  if (node.imageSource === "company_logo") return letterhead.logoUrl
  return node.src?.trim() || null
}

export function CanvasNodeView({
  node,
  pack,
  packKind,
  record,
  letterhead,
  row,
}: {
  node: CanvasNode
  pack: PackCatalog
  packKind: DocumentPackKind
  record: BindableRecord
  letterhead: LetterheadFields
  row?: Record<string, unknown>
}) {
  const connectors = [
    ...connectorCatalog(packKind, pack),
    ...(row && node.connectorId?.startsWith("row.")
      ? rowConnectors(pack, node.connectorId.split(".")[1] ?? "")
      : []),
  ]

  if (node.kind === "group") return null

  if (node.kind === "shape") {
    return <CanvasShapeView node={node} />
  }

  if (node.kind === "image") {
    const src = imageSrc(node, letterhead)
    return (
      <div style={nodeBox(node)}>
        {src ? (
          <img
            src={src}
            alt=""
            style={{ width: "100%", height: "100%", objectFit: "contain" }}
          />
        ) : null}
      </div>
    )
  }

  if (node.kind === "variable") {
    const value = resolveConnectorId(
      node.connectorId,
      connectors,
      { pack, record, letterhead, row },
      node.placeholder ?? "—"
    )
    const connector = connectors.find((item) => item.id === node.connectorId)
    return (
      <div style={nodeBox(node)}>
        {node.showLabel && connector ? (
          <div style={{ fontSize: "9px", color: "#737373" }}>
            {connector.label}
          </div>
        ) : null}
        <div>{value}</div>
      </div>
    )
  }

  return <div style={nodeBox(node)}>{node.text}</div>
}

export function CanvasSectionView({
  node,
  section,
  pack,
  packKind,
  record,
  letterhead,
}: {
  node: LaidOutNode
  section: SectionDocument
  pack: PackCatalog
  packKind: DocumentPackKind
  record: BindableRecord
  letterhead: LetterheadFields
}) {
  const rows = node.sectionRows ?? []
  return (
    <div style={{ ...nodeBox(node), overflow: "hidden" }}>
      <div
        style={{
          position: "relative",
          height: `${section.headerHeight}mm`,
        }}
      >
        {section.header.map((item) => (
          <CanvasNodeView
            key={item.id}
            node={item}
            pack={pack}
            packKind={packKind}
            record={record}
            letterhead={letterhead}
          />
        ))}
      </div>
      {(rows.length > 0 ? rows : [{}]).map((row, index) => (
        <div
          key={index}
          style={{
            position: "relative",
            height: `${section.rowHeight}mm`,
          }}
        >
          {section.row.map((item) => (
            <CanvasNodeView
              key={`${item.id}-${index}`}
              node={item}
              pack={pack}
              packKind={packKind}
              record={record}
              letterhead={letterhead}
              row={row}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

export function CanvasDocumentView({
  document,
  pack,
  packKind,
  record,
  letterhead,
  sections,
  renderNode,
}: {
  document: CanvasDocument
  pack: PackCatalog
  packKind: DocumentPackKind
  record: BindableRecord
  letterhead: LetterheadFields
  sections: Record<string, DocumentSection | SectionDocument>
  renderNode?: (node: LaidOutNode, page: number) => ReactNode
}) {
  const sectionDocs: Record<string, SectionDocument> = {}
  for (const [id, value] of Object.entries(sections)) {
    sectionDocs[id] = "document" in value ? value.document : value
  }
  const pages = layoutCanvasPages(document, sectionDocs, record)
  return (
    <div className="canvas-document">
      {pages.map((nodes, pageIndex) => (
        <article
          key={pageIndex}
          data-canvas-page={pageIndex + 1}
          style={{
            ...PAGE_STYLE,
            breakAfter: pageIndex === pages.length - 1 ? "auto" : "page",
          }}
        >
          {nodes.map((node) =>
            renderNode ? (
              <div key={`${pageIndex}-${node.id}`}>
                {renderNode(node, pageIndex + 1)}
              </div>
            ) : node.kind === "section" &&
              node.sectionId &&
              sectionDocs[node.sectionId] ? (
              <CanvasSectionView
                key={`${pageIndex}-${node.id}`}
                node={node}
                section={sectionDocs[node.sectionId]!}
                pack={pack}
                packKind={packKind}
                record={record}
                letterhead={letterhead}
              />
            ) : (
              <CanvasNodeView
                key={`${pageIndex}-${node.id}`}
                node={node}
                pack={pack}
                packKind={packKind}
                record={record}
                letterhead={letterhead}
              />
            )
          )}
        </article>
      ))}
    </div>
  )
}
