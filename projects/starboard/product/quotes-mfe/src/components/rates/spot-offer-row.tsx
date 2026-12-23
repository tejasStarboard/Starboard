import { formatMoney } from "@workspace/quotes"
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

import type { RateOffer } from "@/lib/quotes-api.types"

const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
})

/** Carriers write dates in several forms, all starting with the calendar day. */
function sailingDay(value: string | null): string {
  if (!value) return "—"
  const date = new Date(value.slice(0, 10))
  return Number.isNaN(date.getTime()) ? value : day.format(date)
}

/** A sailing a carrier is selling now, as the extension read it. */
export function SpotOfferRow({
  offer,
  live,
  selected,
  alreadyAdded = false,
  altRoute = false,
  onToggle,
}: {
  offer: RateOffer
  live: NonNullable<RateOffer["live"]>
  selected: boolean
  alreadyAdded?: boolean
  altRoute?: boolean
  onToggle: (id: string) => void
}) {
  const checked = selected || alreadyAdded
  const transit =
    live.transitDays === null
      ? "—"
      : `${live.transitDays} day${live.transitDays === 1 ? "" : "s"}`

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
          <span className="truncate">{live.carrierName}</span>
          <Badge variant="secondary" className="text-xs font-normal uppercase">
            Live
          </Badge>
          {altRoute ? (
            <Badge variant="outline" className="text-xs font-normal">
              Alt
            </Badge>
          ) : null}
        </ItemTitle>
        <ItemDescription className="truncate">
          {live.productName}
        </ItemDescription>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
          <Fact label="Departs" value={sailingDay(live.departure)} />
          <Fact label="Transit" value={transit} />
          <Fact label="Vessel" value={live.vesselName ?? "—"} />
          <Fact label="Voyage" value={live.voyageNumber ?? "—"} />
          <Fact label="Via" value={live.viaPorts.join(" → ") || "Direct"} />
        </dl>
      </ItemContent>
      <ItemActions className="flex-col items-end gap-0.5">
        <span className="text-sm font-medium tabular-nums">
          {live.total === null ? "—" : formatMoney(live.total, offer.currency)}
        </span>
        <span className="text-xs text-muted-foreground">All charges</span>
      </ItemActions>
    </Item>
  )
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate" title={value}>
        {value}
      </dd>
    </div>
  )
}
