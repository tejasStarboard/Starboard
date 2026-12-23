import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card"

import type { FclPlace, FclRateOffer } from "@/rates/fcl/types"

export function FclRouteHover({ offer }: { offer: FclRateOffer }) {
  const route = `${offer.route.origin.name} → ${offer.route.destination.name}`
  const via =
    offer.route.viaPorts.length === 0
      ? "Direct"
      : `Via ${offer.route.viaPorts.map((port) => port.name).join(", ")}`

  return (
    <HoverCard>
      <HoverCardTrigger
        delay={200}
        closeDelay={100}
        render={
          <Button
            type="button"
            variant="ghost"
            className="h-auto w-full justify-between gap-2 px-0 text-left text-xs font-normal"
            aria-label={`Route: ${route}, ${via}`}
          />
        }
      >
        <span className="truncate underline decoration-dotted underline-offset-2">
          {route}
        </span>
        <Badge variant="outline">{via}</Badge>
      </HoverCardTrigger>
      <HoverCardContent
        side="bottom"
        align="start"
        className="w-[min(22rem,calc(100vw-1.5rem))]"
      >
        <div className="flex flex-col gap-3">
          <dl className="grid grid-cols-[3rem_1fr] gap-x-3 gap-y-2">
            <Stop label="From" place={offer.route.origin} />
            {offer.route.viaPorts.map((port) => (
              <Stop
                key={`${port.code ?? port.name}-${port.terminal ?? ""}`}
                label="Via"
                place={port}
              />
            ))}
            <Stop label="To" place={offer.route.destination} />
          </dl>
          {offer.route.legs.map((leg, index) => (
            <section
              key={`${leg.from.name}-${leg.to.name}-${index}`}
              className="flex flex-col gap-1 border-t border-border pt-2"
            >
              <p className="text-xs font-medium">
                {leg.from.name} → {leg.to.name}
              </p>
              <dl className="grid grid-cols-[3rem_1fr] gap-x-3 gap-y-1">
                <Fact label="Vessel" value={leg.vesselName} />
                <Fact label="Voyage" value={leg.voyageNumber} />
                <Fact label="Service" value={leg.serviceCode} />
              </dl>
            </section>
          ))}
        </div>
      </HoverCardContent>
    </HoverCard>
  )
}

function Stop({ label, place }: { label: string; place: FclPlace }) {
  const terminal =
    place.terminal && place.terminal !== place.name ? place.terminal : null

  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd>
        {place.name}
        {terminal ? (
          <span className="block text-muted-foreground">{terminal}</span>
        ) : null}
      </dd>
    </>
  )
}

function Fact({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </>
  )
}
