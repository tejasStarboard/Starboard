import { DotsThreeIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import {
  catalogStatusLabel,
  readFreightRateContractDetails,
  type CatalogItemRecord,
} from "@workspace/contract"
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
  ItemTitle,
} from "@workspace/ui/components/item"

import { formatValidity, modeLabel } from "@/lib/browse-format"
import type { BrowseLayout } from "@/lib/browse-layout"

function stopCardNav(event: React.SyntheticEvent) {
  event.stopPropagation()
}

export function ContractCard({
  item,
  layout,
  onOpen,
  onDelete,
  onSetActive,
}: {
  item: CatalogItemRecord
  layout: BrowseLayout
  onOpen: (id: string) => void
  onDelete: (id: string) => void
  onSetActive: (id: string, isActive: boolean) => void
}) {
  const details = readFreightRateContractDetails(item.details)
  const grid = layout === "grid"
  const rateCount = details.rates.length

  return (
    <Item
      variant="outline"
      className={
        grid
          ? item.isActive
            ? "h-full flex-col items-stretch p-0"
            : "h-full flex-col items-stretch p-0 text-muted-foreground"
          : item.isActive
            ? "items-stretch p-0"
            : "items-stretch p-0 text-muted-foreground"
      }
    >
      <Card
        size="sm"
        role="button"
        tabIndex={0}
        className={
          item.isActive
            ? "h-full w-full cursor-pointer gap-0 border-0 bg-transparent py-0 shadow-none ring-0 hover:bg-muted/40"
            : "h-full w-full cursor-pointer gap-0 border-0 bg-transparent py-0 text-muted-foreground shadow-none ring-0 hover:bg-muted/40"
        }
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
                  to="/$contractId"
                  params={{ contractId: item.id }}
                  className="truncate hover:underline"
                  onClick={stopCardNav}
                  onKeyDown={stopCardNav}
                >
                  {item.name}
                </Link>
                <Badge variant="outline">
                  {catalogStatusLabel(item.status)}
                </Badge>
                {item.isActive ? null : (
                  <Badge variant="secondary">Inactive</Badge>
                )}
              </ItemTitle>
              <ItemDescription className="flex flex-wrap items-center gap-1.5">
                <Badge variant="secondary">{modeLabel(details.mode)}</Badge>
                <span>{details.carrierName || "No carrier"}</span>
                {details.contractNumber ? (
                  <span className="font-mono">{details.contractNumber}</span>
                ) : null}
                <span className="tabular-nums">
                  {rateCount} rate{rateCount === 1 ? "" : "s"}
                </span>
                <span>{formatValidity(item.validFrom, item.validTo)}</span>
              </ItemDescription>
            </ItemContent>
            <ItemActions onClick={stopCardNav} onKeyDown={stopCardNav}>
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
                  <DropdownMenuItem
                    onClick={() => onSetActive(item.id, !item.isActive)}
                  >
                    {item.isActive ? "Deactivate" : "Activate"}
                  </DropdownMenuItem>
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
