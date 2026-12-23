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
  alreadyAdded = false,
  onToggle,
}: {
  offer: RateOffer
  selected: boolean
  alreadyAdded?: boolean
  onToggle: (id: string) => void
}) {
  const checked = selected || alreadyAdded

  const kind = offerKind(offer)
  const carrier = offer.carrierName?.trim()
  const vendor = offer.vendorName?.trim()
  const title = carrier || vendor || "Unknown carrier"

  return (
    <Item
      variant={checked ? "muted" : "outline"}
      size="sm"
      className={alreadyAdded ? "items-start" : "cursor-pointer items-start"}
      render={alreadyAdded ? <div /> : <label />}
    >
      <ItemMedia>
        <Checkbox
          checked={checked}
          disabled={alreadyAdded}
          onCheckedChange={() => {
            if (!alreadyAdded) onToggle(offer.id)
          }}
          className="mt-0.5"
          aria-label={alreadyAdded ? "Already on this quote" : undefined}
        />
      </ItemMedia>
      <ItemContent className="min-w-0 gap-1">
        <ItemTitle className="flex-wrap gap-1.5">
          <span className="truncate">{title}</span>
          <Badge variant="secondary" className="text-xs font-normal uppercase">
            {kind}
          </Badge>
        </ItemTitle>
        {carrier && vendor && vendor !== carrier ? (
          <ItemDescription>{vendor}</ItemDescription>
        ) : null}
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
