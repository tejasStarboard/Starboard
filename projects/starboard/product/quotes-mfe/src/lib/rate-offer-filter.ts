import type { RateOffer } from "@/lib/quotes-api"

export type SelectableRateKind = "contract" | "spot"

export type SelectedRateOffer = RateOffer & {
  rateKind: SelectableRateKind
}

export function offerKind(offer: RateOffer): SelectableRateKind {
  return offer.source === "network" ? "spot" : "contract"
}

export function transitLabel(offer: RateOffer): string {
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

export function filterRateOffers(
  offers: RateOffer[],
  filters: { carrier: string; spotOnly: boolean; directOnly: boolean }
) {
  const carrier = filters.carrier.trim().toLowerCase()

  return offers.filter((offer) => {
    if (carrier) {
      const names =
        `${offer.carrierName ?? ""} ${offer.vendorName ?? ""}`.toLowerCase()
      if (!names.includes(carrier)) return false
    }
    if (filters.spotOnly && offerKind(offer) !== "spot") return false
    // A rate that does not list its stops cannot be called direct.
    if (filters.directOnly && offer.live?.viaPorts.length !== 0) return false
    return true
  })
}
