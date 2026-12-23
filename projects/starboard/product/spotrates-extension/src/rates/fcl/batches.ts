/**
 * Some carriers answer a few weeks at a time. These ask on by themselves until
 * the sailings pass the last departure date wanted, or there are no more.
 */
import type { FclRateOffer, FclRateSearchResult } from "@/rates/fcl/types"
import { departureDay } from "@/rates/fcl/view"

/** Where the next batch starts, or `null` when the carrier has no more. */
export function laterWeek(
  batch: FclRateSearchResult,
  asked: number
): number | null {
  const next = batch.nextWeekOffset
  if (!batch.loadMore || next === null || next <= asked) return null
  return batch.offers.length > 0 ? next : null
}

/** Whether a sailing already leaves after `toDate`; an empty date is no limit. */
export function goesPast(offers: FclRateOffer[], toDate: string): boolean {
  if (!toDate) return false
  return offers.some(
    (offer) => (departureDay(offer.dates.departure) ?? "") > toDate
  )
}

export function mergeOffers(current: FclRateOffer[], next: FclRateOffer[]) {
  const seen = new Set(current.map((offer) => offer.offerId))
  return [...current, ...next.filter((offer) => !seen.has(offer.offerId))]
}

/** Every batch up to `toDate`. A later batch that fails keeps the earlier ones. */
export async function searchAllBatches(
  search: (weekOffset: number) => Promise<FclRateSearchResult>,
  toDate: string
): Promise<FclRateOffer[]> {
  let batch = await search(0)
  let offers = batch.offers
  let week = laterWeek(batch, 0)
  while (week !== null && !goesPast(offers, toDate)) {
    try {
      batch = await search(week)
    } catch {
      break
    }
    offers = mergeOffers(offers, batch.offers)
    week = laterWeek(batch, week)
  }
  return offers
}
