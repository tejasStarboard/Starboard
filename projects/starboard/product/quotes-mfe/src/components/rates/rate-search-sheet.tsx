import { MagnifyingGlassIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { ItemGroup } from "@workspace/ui/components/item"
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
import { useMemo, useState } from "react"

import { RateOfferRow } from "@/components/rates/rate-offer-row"
import { FilterCombobox } from "@/components/shared/filter-combobox"
import { useCrmCarrierOptions } from "@/hooks/use-crm-company-options"
import { useRateOffers } from "@/hooks/use-rate-offers"
import {
  filterRateOffers,
  offerKind,
  type SelectedRateOffer,
} from "@/lib/rate-offer-filter"

export type {
  SelectableRateKind,
  SelectedRateOffer,
} from "@/lib/rate-offer-filter"

type RateSearchSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  origin?: string | null
  destination?: string | null
  onAdd: (offers: SelectedRateOffer[]) => void
}

export function RateSearchSheet({
  open,
  onOpenChange,
  origin = null,
  destination = null,
  onAdd,
}: RateSearchSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full gap-0 p-0 sm:max-w-xl"
        showCloseButton
      >
        <RateSearchSheetBody
          key={`${origin ?? ""}:${destination ?? ""}:${open ? "open" : "closed"}`}
          open={open}
          origin={origin}
          destination={destination}
          onAdd={onAdd}
          onOpenChange={onOpenChange}
        />
      </SheetContent>
    </Sheet>
  )
}

function RateSearchSheetBody({
  open,
  origin,
  destination,
  onAdd,
  onOpenChange,
}: {
  open: boolean
  origin: string | null
  destination: string | null
  onAdd: (offers: SelectedRateOffer[]) => void
  onOpenChange: (open: boolean) => void
}) {
  const [spotRates, setSpotRates] = useState(false)
  const [carrierFilter, setCarrierFilter] = useState("")
  const [query, setQuery] = useState("")
  const [maxTransit, setMaxTransit] = useState("")
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const offersQuery = useRateOffers({
    enabled: open,
    origin,
    destination,
    spot: spotRates,
  })
  const offers = offersQuery.data ?? []
  const crmCarriers = useCrmCarrierOptions({ enabled: open })
  const carrierOptions = useMemo(() => {
    const names = new Set(crmCarriers.options.map((item) => item.label))
    for (const offer of offers) {
      if (offer.carrierName?.trim()) names.add(offer.carrierName.trim())
    }
    return [...names].map((name) => ({ value: name, label: name }))
  }, [crmCarriers.options, offers])
  const loading = offersQuery.isFetching
  const error =
    offersQuery.error instanceof Error
      ? offersQuery.error.message || "Could not load rates"
      : null

  const filtered = useMemo(
    () =>
      filterRateOffers(offers, {
        carrierFilter,
        query,
        maxTransit,
      }),
    [carrierFilter, maxTransit, offers, query]
  )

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
    <>
      <SheetHeader className="border-b">
        <SheetTitle>Select Rates</SheetTitle>
        <SheetDescription>Choose contract or spot rates.</SheetDescription>
      </SheetHeader>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex flex-col gap-3 border-b p-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">Carrier</Label>
              <FilterCombobox
                value={carrierFilter}
                options={carrierOptions}
                placeholder="Filter by carrier…"
                emptyLabel="All carriers"
                aria-label="Filter by carrier"
                onValueChange={setCarrierFilter}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label className="text-xs text-muted-foreground">Search</Label>
              <div className="relative">
                <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={query}
                  placeholder="Search"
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
                <span className="text-xs text-muted-foreground">
                  {spotRates ? "Showing spot / network" : "Showing contracts"}
                </span>
              </div>
              <Switch
                checked={spotRates}
                onCheckedChange={(checked) => {
                  setSpotRates(checked)
                  setSelectedIds(new Set())
                }}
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
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          {!loading && !error && filtered.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No rates matched this lane.
            </p>
          ) : null}

          <ItemGroup className="gap-3">
            {filtered.map((offer) => (
              <RateOfferRow
                key={offer.id}
                offer={offer}
                selected={selectedIds.has(offer.id)}
                spotMode={spotRates}
                onToggle={toggleOffer}
              />
            ))}
          </ItemGroup>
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
    </>
  )
}
