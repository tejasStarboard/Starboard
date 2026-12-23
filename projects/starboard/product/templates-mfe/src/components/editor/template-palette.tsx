import type { PackCatalog } from "@workspace/quotes"
import type {
  BindableRecord,
  LetterheadFields,
  PaletteItem,
  ProposalLetterhead,
  ProposalModel,
} from "@workspace/documents"
import { MagnifyingGlassIcon } from "@phosphor-icons/react"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { Label } from "@workspace/ui/components/label"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { useMemo, useState } from "react"

import { PaletteBlockPreview } from "@/components/editor/palette-block-preview"

export function TemplatePalette({
  items,
  pack,
  record,
  letterhead,
  model,
  company,
}: {
  items: PaletteItem[]
  pack: PackCatalog
  record: BindableRecord
  letterhead: LetterheadFields
  model?: ProposalModel | null
  company: ProposalLetterhead
}) {
  const [query, setQuery] = useState("")
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return items
    return items.filter((item) => item.label.toLowerCase().includes(needle))
  }, [items, query])

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex flex-col gap-2 border-b p-3">
        <Label className="font-heading text-sm font-medium">Blocks</Label>
        <InputGroup>
          <InputGroupAddon>
            <MagnifyingGlassIcon />
          </InputGroupAddon>
          <InputGroupInput
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search blocks"
            aria-label="Search blocks"
          />
        </InputGroup>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="flex flex-col gap-2 p-3">
          {filtered.length === 0 ? (
            <Empty className="border-0 p-4">
              <EmptyHeader>
                <EmptyTitle>No matching blocks</EmptyTitle>
                <EmptyDescription>
                  Try a different name, such as Header or Charge.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            filtered.map((item) => (
              <Card
                key={item.id}
                size="sm"
                draggable
                tabIndex={0}
                onDragStart={(event) => {
                  event.dataTransfer.setData("text/plain", item.id)
                  event.dataTransfer.effectAllowed = "copy"
                }}
                className="cursor-grab gap-0 py-0 outline-none hover:bg-muted/20 focus-visible:ring-1 focus-visible:ring-ring active:cursor-grabbing"
              >
                <CardHeader className="border-b py-2">
                  <CardTitle>{item.label}</CardTitle>
                </CardHeader>
                <CardContent className="px-0">
                  <PaletteBlockPreview
                    item={item}
                    pack={pack}
                    record={record}
                    letterhead={letterhead}
                    model={model}
                    company={company}
                  />
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
