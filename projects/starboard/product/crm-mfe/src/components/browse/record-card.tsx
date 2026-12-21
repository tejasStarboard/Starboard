import { DotsThreeIcon } from "@phosphor-icons/react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@workspace/ui/components/item"

import type { BrowseLayout } from "@/lib/browse-layout"
import {
  recordStatus,
  recordTitle,
  type CrmBrowseConfig,
} from "@/lib/object-config"

function stopCardNav(event: React.SyntheticEvent) {
  event.stopPropagation()
}

export function RecordCard({
  config,
  record,
  layout,
  subtitle,
  onOpen,
  onDeactivate,
}: {
  config: CrmBrowseConfig
  record: Record<string, unknown> & { id: string; isActive: boolean }
  layout: BrowseLayout
  subtitle: string
  onOpen: (id: string) => void
  onDeactivate: (id: string) => void
}) {
  const grid = layout === "grid"
  const title = recordTitle(record, config.titleField)
  const status = recordStatus(record, config.statusField)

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
        onClick={() => onOpen(record.id)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault()
            onOpen(record.id)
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
          <div
            className={
              grid
                ? "flex min-w-0 items-start justify-between gap-2"
                : "flex min-w-0 flex-1 items-center gap-3"
            }
          >
            <ItemContent className="min-w-0 gap-1">
              <ItemTitle className="max-w-full">
                <span className="truncate font-mono text-sm">{title}</span>
                {status ? <Badge variant="outline">{status}</Badge> : null}
                {record.isActive ? null : (
                  <Badge variant="secondary">Inactive</Badge>
                )}
              </ItemTitle>
              <ItemDescription className="truncate">{subtitle}</ItemDescription>
            </ItemContent>
            <ItemActions onClick={stopCardNav} onKeyDown={stopCardNav}>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Actions for ${title}`}
                    />
                  }
                >
                  <DotsThreeIcon className="size-4" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => onOpen(record.id)}>
                    Open
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => onDeactivate(record.id)}>
                    Deactivate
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
