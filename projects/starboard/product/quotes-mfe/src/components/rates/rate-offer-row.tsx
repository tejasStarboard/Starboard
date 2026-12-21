import { ClockIcon } from "@phosphor-icons/react"
import { formatMoney, parseNumeric } from "@workspace/quotes"
import { Badge } from "@workspace/ui/components/badge"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"

import { offerKind, transitLabel } from "@/lib/rate-offer-filter"
import type { RateOffer } from "@/lib/quotes-api"

export function RateOfferRow({
  offer,
  selected,
  spotMode,
  onToggle,
}: {
  offer: RateOffer
  selected: boolean
  spotMode: boolean
  onToggle: (id: string) => void
}) {
  const kind = offerKind(offer, spotMode)
  const title =
    offer.carrierName?.trim() || offer.vendorName?.trim() || "Unknown carrier"

  return (
    <Item
      variant={selected ? "muted" : "outline"}
      size="sm"
      className="cursor-pointer items-start"
      render={<label />}
    >
      <ItemMedia>
        <Checkbox
          checked={selected}
          onCheckedChange={() => onToggle(offer.id)}
          className="mt-0.5"
        />
      </ItemMedia>
      <ItemContent className="min-w-0 gap-1">
        <ItemTitle className="flex-wrap gap-1.5">
          <span className="truncate">{title}</span>
          {offer.vendorName && offer.vendorName !== offer.carrierName ? (
            <span className="truncate font-normal text-muted-foreground">
              / {offer.vendorName}
            </span>
          ) : null}
          <Badge variant="secondary" className="text-xs font-normal uppercase">
            {kind}
          </Badge>
        </ItemTitle>
        <ItemDescription className="flex flex-wrap items-center justify-between gap-2">
          <span>
            Route: {offer.origin ?? "—"} → {offer.destination ?? "—"}
          </span>
          <span className="inline-flex items-center gap-1">
            <ClockIcon className="size-3.5" />
            {transitLabel(offer)}
          </span>
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <span className="text-sm font-medium tabular-nums">
          {formatMoney(parseNumeric(offer.buyAmount), offer.currency || "USD")}
        </span>
      </ItemActions>
    </Item>
  )
}
