import type { PackCatalog } from "@workspace/quotes"
import {
  collectionRows,
  objectRow,
  resolveFieldValue,
  selectedFields,
  type BindableRecord,
  type DocumentBlock,
  type LetterheadFields,
} from "@workspace/documents"

import { DocumentLetterhead } from "@/components/editor/document-letterhead"

export function BlockView({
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
    if (block.chrome === "footer") {
      return (
        <div className="flex h-full items-end justify-between text-[10px] text-neutral-600">
          <span>{letterhead.website || letterhead.phone}</span>
          <span>{letterhead.name}</span>
        </div>
      )
    }
    return <DocumentLetterhead letterhead={letterhead} />
  }

  if (block.kind === "text") {
    return <p className="text-[11px] leading-4">{block.text || "Text"}</p>
  }

  const fields = selectedFields(pack, block)
  const object = pack.objects.find((item) => item.key === block.objectKey)

  if (block.kind === "collection") {
    const rows = collectionRows(record, block.objectKey)
    return (
      <div className="flex h-full flex-col gap-1 overflow-hidden">
        <p className="text-[10px] font-medium tracking-wide text-neutral-500 uppercase">
          {object?.label ?? block.objectKey}
        </p>
        {rows.length === 0 ? (
          <p className="text-[11px] text-neutral-500">No rows</p>
        ) : (
          <table className="w-full text-left text-[10px]">
            <thead>
              <tr>
                {fields.map((field) => (
                  <th key={field.key} className="pr-2 font-medium">
                    {field.label}
                  </th>
                ))}
              </tr>
            </thead>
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
        )}
      </div>
    )
  }

  const row = objectRow(record, block.objectKey)
  return (
    <div className="flex h-full flex-col gap-1 overflow-hidden">
      <p className="text-[10px] font-medium tracking-wide text-neutral-500 uppercase">
        {object?.label ?? block.objectKey}
      </p>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px]">
        {fields.map((field) => (
          <div key={field.key} className="min-w-0">
            <dt className="text-[10px] text-neutral-500">{field.label}</dt>
            <dd className="truncate">{resolveFieldValue(row, field)}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
