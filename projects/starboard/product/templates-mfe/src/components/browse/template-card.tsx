import { DotsThreeIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import type { DocumentTemplate } from "@workspace/documents"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"

import { BrowseThumb } from "@/components/browse/browse-thumb"
import { formatBrowseDate, packKindLabel } from "@/lib/browse-format"
import type { BrowseLayout } from "@/lib/browse-layout"

function stopCardNav(event: React.SyntheticEvent) {
  event.stopPropagation()
}

export function TemplateCard({
  item,
  layout,
  onOpen,
  onRename,
  onDuplicate,
  onMakeDefault,
  onDelete,
}: {
  item: DocumentTemplate
  layout: BrowseLayout
  onOpen: (id: string) => void
  onRename: (item: DocumentTemplate) => void
  onDuplicate: (id: string) => void
  onMakeDefault: (id: string) => void
  onDelete: (id: string) => void
}) {
  const updated = formatBrowseDate(item.updatedAt)
  const grid = layout === "grid"

  return (
    <Item
      variant="outline"
      className={
        grid ? "h-full flex-col items-stretch p-0" : "items-stretch p-0"
      }
    >
      <Card
        size="sm"
        role="button"
        tabIndex={0}
        className="h-full w-full cursor-pointer gap-0 border-0 bg-transparent py-0 shadow-none ring-0 hover:bg-muted/40"
        onClick={() => onOpen(item.id)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault()
            onOpen(item.id)
          }
        }}
      >
        <CardContent
          className={
            grid
              ? "flex h-full flex-col gap-3 px-3 py-3"
              : "flex items-center gap-3 px-3 py-3"
          }
        >
          <ItemMedia className={grid ? "w-full" : undefined}>
            <BrowseThumb
              label={item.packKind === "booking" ? "BKG" : "QTE"}
              layout={layout}
            />
          </ItemMedia>
          <div
            className={
              grid
                ? "flex min-w-0 items-start justify-between gap-2"
                : "flex min-w-0 flex-1 items-center gap-3"
            }
          >
            <ItemContent className="min-w-0 gap-1">
              <ItemTitle className="max-w-full">
                <Link
                  to="/$templateId"
                  params={{ templateId: item.id }}
                  className="truncate hover:underline"
                  onClick={stopCardNav}
                  onKeyDown={stopCardNav}
                >
                  {item.name}
                </Link>
                {item.isDefault ? (
                  <Badge variant="outline">Default</Badge>
                ) : null}
              </ItemTitle>
              <ItemDescription className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">
                  {packKindLabel(item.packKind)}
                </Badge>
                <span className="font-mono">{item.packId}</span>
                {updated ? (
                  <span className="tabular-nums">Updated {updated}</span>
                ) : null}
              </ItemDescription>
            </ItemContent>
            <ItemActions
              data-no-nav
              onClick={stopCardNav}
              onKeyDown={stopCardNav}
            >
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Actions for ${item.name}`}
                    />
                  }
                >
                  <DotsThreeIcon className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onOpen(item.id)}>
                    Open
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onRename(item)}>
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDuplicate(item.id)}>
                    Duplicate
                  </DropdownMenuItem>
                  {!item.isDefault ? (
                    <DropdownMenuItem onClick={() => onMakeDefault(item.id)}>
                      Make default
                    </DropdownMenuItem>
                  ) : null}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => onDelete(item.id)}
                  >
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </ItemActions>
          </div>
        </CardContent>
      </Card>
    </Item>
  )
}
