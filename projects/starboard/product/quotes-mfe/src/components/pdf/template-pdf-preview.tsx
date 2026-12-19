import type { PackCatalog } from "@workspace/quotes"
import {
  collectionRows,
  objectRow,
  resolveFieldValue,
  selectedFields,
  type BindableRecord,
  type DocumentBlock,
  type LetterheadFields,
  type TemplateDocument,
} from "@workspace/documents"

import { QuoteLetterhead } from "@/components/pdf/quote-letterhead"
import type { CompanyLetterhead } from "@/lib/company-api"

export function TemplatePdfBlock({
  block,
  pack,
  record,
  letterhead,
}: {
  block: DocumentBlock
  pack: PackCatalog
  record: BindableRecord
  letterhead: LetterheadFields
}) {
  if (block.kind === "chrome") {
    if (block.chrome === "header") {
      return (
        <QuoteLetterhead
          company={letterhead}
          className="mb-0 h-full gap-3 px-3 py-2"
        />
      )
    }
    return (
      <div className="flex h-full items-end justify-between text-[10px] text-neutral-600">
        <span>{letterhead.website || letterhead.phone}</span>
        <span>{letterhead.name}</span>
      </div>
    )
  }
  if (block.kind === "text") {
    return <p className="text-[11px]">{block.text}</p>
  }
  const fields = selectedFields(pack, block)
  if (block.kind === "collection") {
    const rows = collectionRows(record, block.objectKey)
    return (
      <table className="w-full text-left text-[10px]">
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {fields.map((field) => (
                <td key={field.key} className="pr-2">
                  {resolveFieldValue(row, field)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    )
  }
  const row = objectRow(record, block.objectKey)
  return (
    <dl className="grid grid-cols-2 gap-1 text-[11px]">
      {fields.map((field) => (
        <div key={field.key}>
          <dt className="text-[10px] text-neutral-500">{field.label}</dt>
          <dd>{resolveFieldValue(row, field)}</dd>
        </div>
      ))}
    </dl>
  )
}

export function TemplatePdfPreview({
  document,
  pack,
  record,
  company,
}: {
  document: TemplateDocument
  pack: PackCatalog
  record: BindableRecord
  company: CompanyLetterhead
}) {
  return (
    <div className="relative mx-auto h-[297mm] w-[210mm] bg-white text-black shadow-lg print:shadow-none">
      {document.blocks.map((block) => (
        <div
          key={block.id}
          className="absolute overflow-hidden"
          style={{
            left: `${block.x}mm`,
            top: `${block.y}mm`,
            width: `${block.w}mm`,
            height: `${block.h}mm`,
          }}
        >
          <TemplatePdfBlock
            block={block}
            pack={pack}
            record={record}
            letterhead={company}
          />
        </div>
      ))}
    </div>
  )
}
