import { CaretDownIcon } from "@phosphor-icons/react"
import { Badge } from "@workspace/ui/components/badge"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import { useState } from "react"

import { FclOfferDetail } from "@/components/quote/fcl-offer-detail"
import type { CarrierId } from "@/carriers/catalog"
import { containerTypeLabel } from "@/quote/containers"
import type { FclPlace, FclRateOffer } from "@/rates/fcl/types"
import { formatMoney, formatRateDate, formatTransit } from "@/rates/format"

const CARRIER_SWATCH: Record<CarrierId, string> = {
  maersk: "var(--carrier-maersk)",
  msc: "var(--carrier-msc)",
  hapag: "var(--carrier-hapag-lloyd)",
  one: "var(--carrier-one)",
  oocl: "var(--carrier-oocl)",
}

export function FclRateCard({ offer }: { offer: FclRateOffer }) {
  const [open, setOpen] = useState(false)
  const priced = offer.status === "priced" && offer.charges.total !== null
  const containers = offer.containers
    .map(
      (container) => `${container.qty}×${containerTypeLabel(container.type)}`
    )
    .join(", ")

  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="border border-border bg-card"
    >
      <div className="flex flex-col gap-3 p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                aria-hidden
                className="size-2.5 shrink-0"
                style={{ background: CARRIER_SWATCH[offer.carrierId] }}
              />
              <p className="truncate font-heading text-sm font-medium">
                {offer.carrierName}
              </p>
            </div>
            {offer.productName ? (
              <p className="mt-1 truncate text-xs text-muted-foreground">
                {offer.productName}
              </p>
            ) : null}
          </div>
          <div className="shrink-0 text-right">
            {priced ? (
              <p className="font-medium tabular-nums">
                {formatMoney(offer.charges.total!, offer.charges.currency)}
              </p>
            ) : (
              <Badge variant="outline">
                {offer.unavailableReason ?? "No space"}
              </Badge>
            )}
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2">
          <ScheduleStop
            label="Departure"
            date={offer.dates.departure}
            place={offer.route.origin}
          />
          <p aria-hidden className="pt-5 text-muted-foreground">
            →
          </p>
          <ScheduleStop
            align="end"
            label="Arrival"
            date={priced ? offer.dates.arrival : null}
            place={offer.route.destination}
          />
        </div>

        <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
          <Meta
            label="Transit"
            value={
              priced && offer.dates.transitMinutes !== null
                ? formatTransit(offer.dates.transitMinutes)
                : "—"
            }
          />
          <Meta label="Vessel" value={offer.vessel.name || "—"} />
          <Meta label="Voyage" value={offer.vessel.voyageNumber || "—"} />
          <Meta label="Routing" value={routingLabel(offer)} />
          <Meta label="Containers" value={containers || "—"} />
        </dl>

        {priced ? (
          <CollapsibleTrigger className="flex w-full items-center justify-between border-t border-border pt-2 text-xs font-medium hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring/50 focus-visible:outline-none">
            {open ? "Hide details" : "Rate details"}
            <CaretDownIcon
              className={`size-4 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
            />
          </CollapsibleTrigger>
        ) : (
          <p className="border-t border-border pt-2 text-xs text-muted-foreground">
            No space on this sailing
          </p>
        )}
      </div>
      {priced ? (
        <CollapsibleContent className="border-t border-border px-3 py-3">
          <FclOfferDetail offer={offer} />
        </CollapsibleContent>
      ) : null}
    </Collapsible>
  )
}

function ScheduleStop({
  label,
  date,
  place,
  align = "start",
}: {
  label: string
  date: string | null
  place: FclPlace
  align?: "start" | "end"
}) {
  const terminal =
    place.terminal && place.terminal !== place.name ? place.terminal : null

  return (
    <div className={`min-w-0 ${align === "end" ? "text-right" : ""}`}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 font-medium tabular-nums">{formatRateDate(date)}</p>
      <p className="truncate text-xs">{place.name}</p>
      {terminal ? (
        <p className="truncate text-xs text-muted-foreground" title={terminal}>
          {terminal}
        </p>
      ) : null}
    </div>
  )
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="truncate" title={value}>
        {value}
      </dd>
    </div>
  )
}

function routingLabel(offer: FclRateOffer): string {
  if (offer.route.viaPorts.length === 0) {
    return "Direct"
  }

  return offer.route.viaPorts.map((port) => port.name).join(", ")
}
