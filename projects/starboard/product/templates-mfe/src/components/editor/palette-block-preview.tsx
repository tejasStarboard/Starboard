import type { PackCatalog } from "@workspace/quotes"
import type {
  BindableRecord,
  DocumentBlock,
  LetterheadFields,
  PaletteItem,
  ProposalLetterhead,
  ProposalModel,
} from "@workspace/documents"
import {
  isProposalVisual,
  ProposalRoleView,
} from "@workspace/documents/proposal-view"

import { BlockView } from "@/components/editor/block-view"

function previewBlock(item: PaletteItem): DocumentBlock {
  return {
    id: item.id,
    kind: item.kind,
    objectKey: item.objectKey,
    fieldKeys: item.fieldKeys,
    chrome: item.chrome,
    role: item.role,
    page: 1,
    x: 0,
    y: 0,
    w: 80,
    h: 24,
    repeat: item.kind === "chrome" ? "every-page" : "none",
    text:
      item.role === "title"
        ? "Proposal"
        : item.role === "price-details"
          ? "Price Details"
          : item.role === "price-card"
            ? "0"
            : item.kind === "text"
              ? "Notes"
              : undefined,
  }
}

export function PaletteBlockPreview({
  item,
  pack,
  record,
  letterhead,
  model,
  company,
}: {
  item: PaletteItem
  pack: PackCatalog
  record: BindableRecord
  letterhead: LetterheadFields
  model?: ProposalModel | null
  company: ProposalLetterhead
}) {
  const block = previewBlock(item)
  const proposal = Boolean(model) && isProposalVisual(block)

  return (
    <div className="pointer-events-none min-h-[4.75rem] overflow-hidden bg-white px-2 py-1.5">
      {proposal && model ? (
        <ProposalRoleView block={block} model={model} company={company} />
      ) : (
        <BlockView
          block={block}
          pack={pack}
          record={record}
          letterhead={letterhead}
        />
      )}
    </div>
  )
}
