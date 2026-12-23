import { Alert, AlertDescription } from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { ItemGroup } from "@workspace/ui/components/item"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import type { FxRateTable } from "@workspace/fx/convert"
import { useMemo, useState } from "react"

import {
  CarrierFilterMenu,
  DepartsFromPicker,
  RateFilterMenu,
  RateSortMenu,
} from "@/components/rates/rate-list-toolbar"
import { RateOfferRow } from "@/components/rates/rate-offer-row"
import { SpotErrorText } from "@/components/rates/spot-error-text"
import { SpotOfferRow } from "@/components/rates/spot-offer-row"
import { useCrmCarrierOptions } from "@/hooks/use-crm-company-options"
import { useRateOffers } from "@/hooks/use-rate-offers"
import { useSpotRouteAlts } from "@/hooks/use-spot-route-alts"
import { useHasStatusBar } from "@/hooks/use-spot-rates"
import {
  filterRateOffers,
  offerKind,
  type SelectedRateOffer,
} from "@/lib/rate-offer-filter"
import {
  DEFAULT_RATE_SORT,
  sortRateOffers,
  type RateSort,
} from "@/lib/rate-offer-sort"
import { rateDedupKey } from "@/lib/rate-dedup-key"
import type { RateOffer } from "@/lib/quotes-api.types"
import type { QuoteLaneRoute } from "@/lib/spot-rate-search"
import { spotRatesError, type SpotRatesState } from "@/lib/spot-rate-state"

export type {
  SelectableRateKind,
  SelectedRateOffer,
} from "@/lib/rate-offer-filter"

type RateSearchSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  route?: QuoteLaneRoute
  /** Used to order prices in different currencies. */
  fx: FxRateTable
  /** Set by the quote's spot rates switch. */
  spotRates: boolean
  onAdd: (offers: SelectedRateOffer[]) => void
  /** Dedup keys of rates already on this lane. */
  addedKeys: ReadonlySet<string>
  /** The extension's search for this lane. */
  live?: LiveSpotRates
}

type LiveSpotRates = {
  state: SpotRatesState
  offers: RateOffer[]
  departsFrom: string
  onSearch: (departsFrom?: string) => void
}

export function RateSearchSheet({
  open,
  onOpenChange,
  route = {
    origin: null,
    destination: null,
    originVia: null,
    destinationVia: null,
  },
  fx,
  spotRates,
  onAdd,
  addedKeys,
  live,
}: RateSearchSheetProps) {
  // Where the shell shows its status bar, the sheet stops above it and leaves
  // it usable. A modal sheet would block it, so only its backdrop closes it.
  const hasStatusBar = useHasStatusBar()

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      modal={!hasStatusBar}
      disablePointerDismissal={hasStatusBar}
    >
      <SheetContent
        side="right"
        // Phones get the full screen; wider ones 40% of it, never under 600px.
        className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:w-[40vw] data-[side=right]:sm:max-w-none data-[side=right]:sm:min-w-[600px] md:data-[side=right]:bottom-6 md:data-[side=right]:h-auto"
        overlayProps={{
          className: "md:bottom-6",
          onClick: () => onOpenChange(false),
        }}
        showCloseButton
      >
        <RateSearchSheetBody
          key={`${route.origin ?? ""}:${route.originVia ?? ""}:${route.destinationVia ?? ""}:${route.destination ?? ""}:${open ? "open" : "closed"}`}
          open={open}
          route={route}
          fx={fx}
          spotRates={spotRates}
          onAdd={onAdd}
          addedKeys={addedKeys}
          onOpenChange={onOpenChange}
          live={live}
          hasStatusBar={hasStatusBar}
        />
      </SheetContent>
    </Sheet>
  )
}

function RateSearchSheetBody({
  open,
  route,
  fx,
  spotRates,
  onAdd,
  addedKeys,
  onOpenChange,
  live,
  hasStatusBar,
}: {
  open: boolean
  route: QuoteLaneRoute
  fx: FxRateTable
  spotRates: boolean
  onAdd: (offers: SelectedRateOffer[]) => void
  addedKeys: ReadonlySet<string>
  onOpenChange: (open: boolean) => void
  live?: LiveSpotRates
  /** The shell's status bar then shows search progress. */
  hasStatusBar: boolean
}) {
  const { origin, destination, originVia, destinationVia } = route
  const [carrier, setCarrier] = useState("")
  const [spotOnly, setSpotOnly] = useState(false)
  const [directOnly, setDirectOnly] = useState(false)
  const [chosenSort, setSort] = useState<RateSort>(DEFAULT_RATE_SORT)
  // Contracts have no sailing date, so that order falls back to price.
  const sort: RateSort =
    !spotRates && chosenSort.key === "departure"
      ? { ...chosenSort, key: "price" }
      : chosenSort
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const contracts = useRateOffers({
    enabled: open,
    origin,
    destination,
    spot: false,
  })
  const partners = useRateOffers({
    enabled: open && spotRates,
    origin,
    destination,
    spot: true,
  })
  // Spot rates are listed alongside contracts, not instead of them.
  const offers = useMemo(
    () => [
      ...(spotRates ? [...(live?.offers ?? []), ...(partners.data ?? [])] : []),
      ...(contracts.data ?? []),
    ],
    [spotRates, live?.offers, partners.data, contracts.data]
  )
  const searchingCarriers = spotRates && live?.state.status === "searching"
  // With a status bar, a failed search is marked there instead.
  const searchError =
    spotRates && live && !hasStatusBar ? spotRatesError(live.state) : null
  const crmCarriers = useCrmCarrierOptions({ enabled: open })
  const carriers = useMemo(() => {
    const names = new Set(crmCarriers.options.map((item) => item.label))
    for (const offer of offers) {
      if (offer.carrierName?.trim()) names.add(offer.carrierName.trim())
    }
    return [...names]
  }, [crmCarriers.options, offers])
  const loading = contracts.isFetching || (spotRates && partners.isFetching)
  const error =
    contracts.error instanceof Error
      ? contracts.error.message || "Could not load rates"
      : null

  const altRouteIds = useSpotRouteAlts(offers, originVia, destinationVia)
  const filtered = sortRateOffers(
    filterRateOffers(offers, {
      carrier,
      spotOnly: spotRates && spotOnly,
      directOnly: spotRates && directOnly,
    }),
    sort,
    fx
  )
  // A filtered-out rate is not added, so it is not counted either.
  const picked = filtered.filter(
    (offer) => selectedIds.has(offer.id) && !addedKeys.has(rateDedupKey(offer))
  )

  function toggleOffer(id: string) {
    const offer = filtered.find((item) => item.id === id)
    if (offer && addedKeys.has(rateDedupKey(offer))) return
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function handleAdd() {
    if (picked.length === 0) return
    onAdd(
      picked.map((offer) => ({
        ...offer,
        rateKind: offerKind(offer),
      }))
    )
    onOpenChange(false)
  }

  const routeLabel = [
    origin?.trim() || "Origin",
    destination?.trim() || "Destination",
  ].join(" → ")

  return (
    <>
      <SheetHeader className="border-b">
        <SheetTitle>Choose rates</SheetTitle>
        <SheetDescription>Add rates to your quote.</SheetDescription>
      </SheetHeader>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex flex-col gap-3 border-b p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-0.5 text-xs">
              <span className="truncate">{routeLabel}</span>
              <span className="text-muted-foreground">
                {loading
                  ? "Loading…"
                  : `${filtered.length} rate${filtered.length === 1 ? "" : "s"}`}
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {live && spotRates ? (
                <DepartsFromPicker
                  value={live.departsFrom}
                  onChange={(day) => {
                    setSelectedIds(new Set())
                    live.onSearch(day)
                  }}
                />
              ) : null}
              <CarrierFilterMenu
                value={carrier}
                carriers={carriers}
                onChange={setCarrier}
              />
              {spotRates ? (
                <RateFilterMenu
                  spotOnly={spotOnly}
                  onSpotOnly={setSpotOnly}
                  directOnly={directOnly}
                  onDirectOnly={setDirectOnly}
                />
              ) : null}
              <RateSortMenu
                sort={sort}
                departures={spotRates}
                onChange={setSort}
              />
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {error ? (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
          {searchingCarriers ? (
            <p className="mb-4 text-sm text-muted-foreground" role="status">
              {hasStatusBar
                ? "Searching carriers. Progress is in the status bar."
                : "Searching carriers…"}
            </p>
          ) : null}
          {searchError ? (
            <Alert className="mb-4">
              <AlertDescription>
                <SpotErrorText error={searchError} />
              </AlertDescription>
            </Alert>
          ) : null}
          {!loading && !searchingCarriers && !error && filtered.length === 0 ? (
            <Empty className="border p-4">
              <EmptyHeader>
                <EmptyTitle>No rates matched this lane</EmptyTitle>
                <EmptyDescription>
                  Change the filters or search again.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : null}

          <ItemGroup className="gap-3">
            {filtered.map((offer) =>
              offer.live ? (
                <SpotOfferRow
                  key={offer.id}
                  offer={offer}
                  live={offer.live}
                  selected={selectedIds.has(offer.id)}
                  alreadyAdded={addedKeys.has(rateDedupKey(offer))}
                  altRoute={altRouteIds.has(offer.id)}
                  onToggle={toggleOffer}
                />
              ) : (
                <RateOfferRow
                  key={offer.id}
                  offer={offer}
                  selected={selectedIds.has(offer.id)}
                  alreadyAdded={addedKeys.has(rateDedupKey(offer))}
                  onToggle={toggleOffer}
                />
              )
            )}
          </ItemGroup>
        </div>
      </div>

      <SheetFooter className="border-t sm:flex-row sm:justify-between">
        <span className="text-xs text-muted-foreground">
          {picked.length} selected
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
            disabled={picked.length === 0}
            onClick={handleAdd}
          >
            Add {picked.length || ""} rate{picked.length === 1 ? "" : "s"}
          </Button>
        </div>
      </SheetFooter>
    </>
  )
}
