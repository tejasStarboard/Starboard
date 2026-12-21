import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { cn } from "@workspace/ui/lib/utils"
import type { CSSProperties } from "react"

import type { CarrierListItem } from "@/lib/settings-schemas"

const CARRIER_ACCENTS: Record<string, string> = {
  msc: "var(--carrier-msc)",
  maersk: "var(--carrier-maersk)",
  "cma-cgm": "var(--carrier-cma-cgm)",
  "hapag-lloyd": "var(--carrier-hapag-lloyd)",
  one: "var(--carrier-one)",
  oocl: "var(--carrier-oocl)",
  hls: "var(--carrier-hls)",
  "ecu-worldwide": "var(--carrier-ecu-worldwide)",
  "vanguard-logistics": "var(--carrier-vanguard-logistics)",
  odyssey: "var(--carrier-odyssey)",
}

const CARRIER_ACCENT_TOKENS = {
  "--carrier-msc": "oklch(0.84 0.16 95)",
  "--carrier-maersk": "oklch(0.72 0.1 220)",
  "--carrier-cma-cgm": "oklch(0.55 0.22 25)",
  "--carrier-hapag-lloyd": "oklch(0.72 0.16 55)",
  "--carrier-one": "oklch(0.42 0.16 320)",
  "--carrier-oocl": "oklch(0.55 0.2 25)",
  "--carrier-hls": "oklch(0.62 0.1 180)",
  "--carrier-ecu-worldwide": "oklch(0.64 0.17 145)",
  "--carrier-vanguard-logistics": "oklch(0.34 0.06 250)",
  "--carrier-odyssey": "oklch(0.55 0.18 260)",
  "--carrier-fallback": "oklch(0.55 0.03 250)",
} as CSSProperties

export function CarrierCard({
  carrier,
  selected,
  onSelect,
}: {
  carrier: CarrierListItem
  selected: boolean
  onSelect: () => void
}) {
  const accent = CARRIER_ACCENTS[carrier.slug] ?? "var(--carrier-fallback)"

  return (
    <Card
      role="button"
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          onSelect()
        }
      }}
      className={cn(
        "min-h-52 w-full max-w-96 min-w-0 flex-1 cursor-pointer gap-0 py-0 transition-[box-shadow,ring-color] sm:min-w-[18rem]",
        "hover:ring-foreground/20",
        selected && "shadow-md ring-foreground/40"
      )}
      style={CARRIER_ACCENT_TOKENS}
    >
      <CardHeader className="border-b-0 pb-0">
        <CardAction>
          <Badge variant="outline">{carrier.type}</Badge>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col items-center justify-center gap-3 px-5 py-6">
        <span
          aria-hidden
          className="size-3 shrink-0 rounded-full ring-1 ring-foreground/15"
          style={{ backgroundColor: accent }}
        />
        <CardTitle className="text-center text-base font-semibold tracking-tight">
          {carrier.name}
        </CardTitle>
      </CardContent>
      <CardFooter className="justify-between gap-3">
        <CardDescription className="min-w-0 truncate">
          {carrier.configured
            ? (carrier.username ?? "Credentials saved")
            : "Not connected"}
        </CardDescription>
        <Badge variant={carrier.configured ? "default" : "outline"}>
          {carrier.configured ? "Login saved" : "Not set"}
        </Badge>
      </CardFooter>
    </Card>
  )
}
