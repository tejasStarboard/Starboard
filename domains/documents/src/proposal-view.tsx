import type { CSSProperties, ReactNode } from "react"

import {
  expandProposalBlocks,
  isProposalRole,
  withProposalBlocks,
} from "./proposal-blocks"
import { ProposalRoleView } from "./proposal-sections"
import type { ProposalLetterhead, ProposalModel } from "./proposal"
import type { DocumentBlock, TemplateDocument } from "./types"

const PAGE: CSSProperties = {
  position: "relative",
  boxSizing: "border-box",
  width: "210mm",
  minHeight: "297mm",
  margin: "0 auto",
  background: "#fff",
  color: "#111",
  fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  boxShadow: "0 10px 30px rgba(15, 23, 42, 0.12)",
}

export function proposalDocumentBlocks(
  document: TemplateDocument | undefined,
  cardCount: number
): DocumentBlock[] {
  const seeded = withProposalBlocks(
    document ?? {
      page: { widthMm: 210, heightMm: 297 },
      layout: "proposal",
      blocks: [],
    }
  )
  return expandProposalBlocks(seeded.blocks, cardCount)
}

function blocksOnPage(blocks: DocumentBlock[], page: number) {
  return blocks.filter(
    (block) => block.repeat === "every-page" || block.page === page
  )
}

export function proposalPageCount(blocks: DocumentBlock[]) {
  return Math.max(1, ...blocks.map((block) => block.page), 1)
}

export function isProposalVisual(block: DocumentBlock) {
  return (
    Boolean(block.role && isProposalRole(block.role)) ||
    block.kind === "chrome" ||
    (block.kind === "text" && !block.objectKey)
  )
}

export function ProposalPages({
  blocks,
  renderBlock,
  onPageClick,
  onPageDrop,
}: {
  blocks: DocumentBlock[]
  renderBlock: (block: DocumentBlock, page: number) => ReactNode
  onPageClick?: (page: number) => void
  onPageDrop?: (
    page: number,
    event: {
      clientX: number
      clientY: number
      dataTransfer: DataTransfer | null
    }
  ) => void
}) {
  const pages = proposalPageCount(blocks)
  return (
    <div className="proposal-document" style={{ color: "#111" }}>
      {Array.from({ length: pages }, (_, index) => {
        const page = index + 1
        return (
          <article
            key={page}
            data-proposal-page={page}
            style={{
              ...PAGE,
              breakAfter: page === pages ? "auto" : "page",
              marginBottom: page === pages ? 0 : 24,
            }}
            onClick={() => onPageClick?.(page)}
            onDragOver={(event) => {
              if (!onPageDrop) return
              event.preventDefault()
            }}
            onDrop={(event) => {
              if (!onPageDrop) return
              event.preventDefault()
              onPageDrop(page, event)
            }}
          >
            {blocksOnPage(blocks, page).map((block) => (
              <div
                key={`${page}-${block.id}`}
                style={{
                  position: "absolute",
                  left: `${block.x}mm`,
                  top: `${block.y}mm`,
                  width: `${block.w}mm`,
                  height: `${block.h}mm`,
                  overflow: "hidden",
                }}
              >
                {renderBlock(block, page)}
              </div>
            ))}
          </article>
        )
      })}
    </div>
  )
}

export function ProposalDocument({
  model,
  company,
  blocks,
  document,
  renderBlock,
}: {
  model: ProposalModel
  company: ProposalLetterhead
  blocks?: DocumentBlock[]
  document?: TemplateDocument
  renderBlock?: (block: DocumentBlock, page: number) => ReactNode
}) {
  const resolved =
    blocks ?? proposalDocumentBlocks(document, model.cards.length)
  return (
    <ProposalPages
      blocks={resolved}
      renderBlock={(block, page) =>
        renderBlock ? (
          renderBlock(block, page)
        ) : isProposalVisual(block) ? (
          <ProposalRoleView block={block} model={model} company={company} />
        ) : null
      }
    />
  )
}

export { ProposalRoleView }
