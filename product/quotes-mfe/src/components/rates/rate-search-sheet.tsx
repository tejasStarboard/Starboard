import { ClockIcon, MagnifyingGlassIcon } from "@phosphor-icons/react"
import { formatMoney, parseNumeric } from "@workspace/quotes"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import { Input } from "@workspace/ui/components/input"
import { Label } from "@workspace/ui/components/label"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Switch } from "@workspace/ui/components/switch"
import { useEffect, useMemo, useState } from "react"

import {
  searchNetworkOffers,
  searchRates,
  type RateOffer,
} from "@/lib/quotes-api"

export type SelectableRateKind = "contract" | "spot"

export type SelectedRateOffer = RateOffer & {
  rateKind: SelectableRateKind
}

type RateSearchSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  origin?: string | null
  destination?: string | null
  onAdd: (offers: SelectedRateOffer[]) => void
}

function offerKind(offer: RateOffer, spotMode: boolean): SelectableRateKind {
  if (spotMode || offer.source === "network") return "spot"
  return "contract"
}

function transitLabel(offer: RateOffer): string {
  if (offer.transitDaysMin != null && offer.transitDaysMax != null) {
    if (offer.transitDaysMin === offer.transitDaysMax) {
      return `${offer.transitDaysMin} DAYS`
    }
    return `${offer.transitDaysMin}–${offer.transitDaysMax} DAYS`
  }
  if (offer.transitDaysMin != null) return `${offer.transitDaysMin} DAYS`
  if (offer.transitDaysMax != null) return `${offer.transitDaysMax} DAYS`
  return "TBA"
}

export function RateSearchSheet({
  open,
  onOpenChange,
  origin = null,
  destination = null,
  onAdd,
}: RateSearchSheetProps) {
  const [spotRates, setSpotRates] = useState(false)
  const [carrierFilter, setCarrierFilter] = useState("")
  const [query, setQuery] = useState("")
  const [maxTransit, setMaxTransit] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [offers, setOffers] = useState<RateOffer[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setLoading(true)
    setError(null)
    setSelectedIds(new Set())

    const search = spotRates
      ? searchNetworkOffers({
          origin: origin || undefined,
          destination: destination || undefined,
        }).catch(() => searchRates({
          origin: origin || undefined,
          destination: destination || undefined,
        }))
      : searchRates({
          origin: origin || undefined,
          destination: destination || undefined,
        })

    void search
      .then((items) => {
        if (cancelled) return
        setOffers(items)
      })
      .catch((err: Error) => {
        if (cancelled) return
        setOffers([])
        setError(err.message || "Could not load rates")
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [destination, open, origin, spotRates])

  const filtered = useMemo(() => {
    const carrierQ = carrierFilter.trim().toLowerCase()
    const textQ = query.trim().toLowerCase()
    const maxDays = maxTransit.trim() ? Number(maxTransit) : null

    return offers.filter((offer) => {
      if (carrierQ) {
        const hay = `${offer.carrierName ?? ""} ${offer.vendorName ?? ""}`.toLowerCase()
        if (!hay.includes(carrierQ)) return false
      }
      if (textQ) {
        const hay =
          `${offer.carrierName ?? ""} ${offer.vendorName ?? ""} ${offer.origin ?? ""} ${offer.destination ?? ""}`.toLowerCase()
        if (!hay.includes(textQ)) return false
      }
      if (maxDays != null && Number.isFinite(maxDays)) {
        const transit = offer.transitDaysMax ?? offer.transitDaysMin
        if (transit != null && transit > maxDays) return false
      }
      return true
    })
  }, [carrierFilter, maxTransit, offers, query])

  function toggleOffer(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function handleAdd() {
    const selected = filtered
      .filter((offer) => selectedIds.has(offer.id))
      .map((offer) => ({
        ...offer,
        rateKind: offerKind(offer, spotRates),
      }))
    if (selected.length === 0) return
    onAdd(selected)
    onOpenChange(false)
  }

  const routeLabel = [
    origin?.trim() || "Origin",
    destination?.trim() || "Destination",
  ].join(" → ")

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 sm:max-w-xl"
        showCloseButton
      >
        <SheetHeader className="border-b">
          <SheetTitle>Select Rates</SheetTitle>
          <SheetDescription>
            Multi-select Contract or Spot rates to add as alternatives.
          </SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <div className="flex flex-col gap-3 border-b p-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-muted-foreground">Carrier</Label>
                <Input
                  value={carrierFilter}
                  placeholder="Filter by carrier…"
                  onChange={(event) => setCarrierFilter(event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-muted-foreground">Search</Label>
                <div className="relative">
                  <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={query}
                    placeholder="Search rates"
                    className="pl-8"
                    onChange={(event) => setQuery(event.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <Label className="text-xs text-muted-foreground">
                  Max transit
                </Label>
                <Input
                  value={maxTransit}
                  inputMode="numeric"
                  placeholder="Days"
                  onChange={(event) => setMaxTransit(event.target.value)}
                />
              </div>
              <div className="flex items-end justify-between gap-3 pb-1">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-medium">Spot Rates</span>
                  <span className="text-[11px] text-muted-foreground">
                    {spotRates ? "Showing spot / network" : "Showing contracts"}
                  </span>
                </div>
                <Switch
                  checked={spotRates}
                  onCheckedChange={setSpotRates}
                  aria-label="Toggle spot rates"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground">{routeLabel}</span>
              <span className="text-muted-foreground">
                {loading
                  ? "Loading…"
                  : `${filtered.length} rate${filtered.length === 1 ? "" : "s"}`}
              </span>
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {error ? (
              <p className="text-sm text-destructive">{error}</p>
            ) : null}
            {!loading && !error && filtered.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No rates matched this lane.
              </p>
            ) : null}

            <ul className="flex flex-col gap-3">
              {filtered.map((offer) => {
                const kind = offerKind(offer, spotRates)
                const selected = selectedIds.has(offer.id)
                const title =
                  offer.carrierName?.trim() ||
                  offer.vendorName?.trim() ||
                  "Unknown carrier"
                return (
                  <li key={offer.id}>
                    <label
                      className={`flex cursor-pointer flex-col gap-2 border p-3 transition-colors ${
                        selected ? "border-foreground/40 bg-muted/30" : ""
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <Checkbox
                          checked={selected}
                          onCheckedChange={() => toggleOffer(offer.id)}
                          className="mt-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="truncate text-sm font-medium">
                              {title}
                            </span>
                            {offer.vendorName &&
                            offer.vendorName !== offer.carrierName ? (
                              <span className="truncate text-xs text-muted-foreground">
                                / {offer.vendorName}
                              </span>
                            ) : null}
                            <Badge
                              variant="secondary"
                              className="text-[10px] font-normal uppercase"
                            >
                              {kind}
                            </Badge>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                            <span>
                              Route: {offer.origin ?? "—"} →{" "}
                              {offer.destination ?? "—"}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <ClockIcon className="size-3.5" />
                              {transitLabel(offer)}
                            </span>
                          </div>
                          <div className="mt-2 text-sm font-medium tabular-nums">
                            {formatMoney(
                              parseNumeric(offer.buyAmount),
                              offer.currency || "USD"
                            )}
                          </div>
                        </div>
                      </div>
                    </label>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>

        <SheetFooter className="border-t sm:flex-row sm:justify-between">
          <span className="text-xs text-muted-foreground">
            {selectedIds.size} selected
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={handleAdd}
            >
              Add {selectedIds.size || ""} rate
              {selectedIds.size === 1 ? "" : "s"}
            </Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
