import type { RateOffer } from "@/lib/quotes-api"

export type SelectableRateKind = "contract" | "spot"

export type SelectedRateOffer = RateOffer & {
  rateKind: SelectableRateKind
}

export function offerKind(
  offer: RateOffer,
  spotMode: boolean
): SelectableRateKind {
  if (spotMode || offer.source === "network") return "spot"
  return "contract"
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
  filters: {
    carrierFilter: string
    query: string
    maxTransit: string
  }
) {
  const carrierQ = filters.carrierFilter.trim().toLowerCase()
  const textQ = filters.query.trim().toLowerCase()
  const maxDays = filters.maxTransit.trim() ? Number(filters.maxTransit) : null

  return offers.filter((offer) => {
    if (carrierQ) {
      const hay =
        `${offer.carrierName ?? ""} ${offer.vendorName ?? ""}`.toLowerCase()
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
}
