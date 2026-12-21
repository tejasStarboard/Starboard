import { PlusIcon, TrashIcon } from "@phosphor-icons/react"
import type { FreightContractRate } from "@workspace/contract"
import { Button } from "@workspace/ui/components/button"
import { useEffect, useRef } from "react"

import { LocationCombobox } from "@/components/editor/location-combobox"

const MAX_VIA_PORTS = 5

type LaneStop = {
  key: string
  name: string
  role: "origin" | "via" | "destination"
}

const ROLE_LABEL = {
  origin: "Origin",
  via: "Via",
  destination: "Destination",
} as const

export function ContractLaneRoute({
  rate,
  onChange,
}: {
  rate: FreightContractRate
  onChange: (rate: FreightContractRate) => void
}) {
  const stops = stopsFromRate(rate)
  const viaCount = stops.filter((stop) => stop.role === "via").length
  const canAddVia = viaCount < MAX_VIA_PORTS
  const routeRef = useRef<HTMLDivElement>(null)
  const previousViaCount = useRef(viaCount)

  useEffect(() => {
    if (viaCount > previousViaCount.current) {
      routeRef.current?.scrollTo({
        left: routeRef.current.scrollWidth,
        behavior: "smooth",
      })
    }
    previousViaCount.current = viaCount
  }, [viaCount])

  function commit(next: LaneStop[]) {
    onChange({ ...rate, ...routeFromStops(next) })
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-heading text-xs">Route</h3>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={!canAddVia}
          title={canAddVia ? undefined : "Up to 5 via locations"}
          onClick={() => {
            if (!canAddVia) return
            commit(addViaStop(stops))
          }}
        >
          <PlusIcon className="size-4" />
          Add location
        </Button>
      </div>
      <div
        ref={routeRef}
        className="flex scrollbar-none items-end gap-2 overflow-x-auto overscroll-x-contain"
      >
        {stops.map((stop, index) => (
          <div
            key={stop.key}
            className="flex min-w-[11.5rem] flex-1 items-end gap-1"
          >
            {index > 0 ? (
              <span className="mb-2 shrink-0 text-muted-foreground">→</span>
            ) : null}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="text-xs text-muted-foreground">
                {ROLE_LABEL[stop.role]}
              </span>
              <LocationCombobox
                value={stop.name}
                aria-label={`${ROLE_LABEL[stop.role]} location`}
                placeholder={ROLE_LABEL[stop.role]}
                onValueChange={(name) =>
                  commit(
                    stops.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, name } : item
                    )
                  )
                }
              />
            </div>
            {stop.role === "via" ? (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label={`Remove ${stop.name.trim() || "via location"}`}
                onClick={() =>
                  commit(stops.filter((_, itemIndex) => itemIndex !== index))
                }
              >
                <TrashIcon className="size-4" />
              </Button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  )
}

function stopsFromRate(rate: FreightContractRate): LaneStop[] {
  return [
    { key: "origin", name: rate.origin, role: "origin" },
    ...(rate.viaPorts ?? []).map((name, index) => ({
      key: `via-${index}`,
      name,
      role: "via" as const,
    })),
    { key: "destination", name: rate.destination, role: "destination" },
  ]
}

function routeFromStops(stops: LaneStop[]) {
  return {
    origin: stops.find((stop) => stop.role === "origin")?.name ?? "",
    destination: stops.find((stop) => stop.role === "destination")?.name ?? "",
    viaPorts: stops
      .filter((stop) => stop.role === "via")
      .map((stop) => stop.name),
  }
}

function addViaStop(stops: LaneStop[]) {
  const next = [...stops]
  const destinationIndex = next.findIndex((stop) => stop.role === "destination")
  const via: LaneStop = {
    key: `via-${next.length}`,
    name: "",
    role: "via",
  }
  if (destinationIndex === -1) next.push(via)
  else next.splice(destinationIndex, 0, via)
  return next
}
