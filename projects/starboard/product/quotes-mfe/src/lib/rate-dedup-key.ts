import type { RateOffer } from "@/lib/quotes-api.types"

const LIVE_KEY_PARTS = 8

/**
 * Identity of a listed rate. The same rate keeps this key across searches,
 * so a quote can tell when that rate is already on it.
 *
 * A live sailing is identified by the voyage itself. Carrier offering ids
 * can change on the next search, so they stay out of the key.
 */
export function rateDedupKey(
  offer: Pick<RateOffer, "id" | "source" | "live">
): string {
  if (offer.live) {
    const live = offer.live
    return [
      "live",
      live.carrierName.trim(),
      live.productName.trim(),
      live.departure ?? "",
      live.arrival ?? "",
      live.vesselName ?? "",
      live.voyageNumber ?? "",
      live.viaPorts.join(">"),
    ].join("\u001f")
  }
  return `${offer.source}:${offer.id}`
}

/** Drops a trailing offering id from a live key saved before that id left the key. */
export function savedRateDedupKey(key: string): string {
  if (!key.startsWith("live\u001f")) return key
  const parts = key.split("\u001f")
  if (parts.length <= LIVE_KEY_PARTS) return key
  return parts.slice(0, LIVE_KEY_PARTS).join("\u001f")
}

export function addedRateKeys(
  options: ReadonlyArray<{ dedupKey: string | null }>
): Set<string> {
  const keys = new Set<string>()
  for (const option of options) {
    if (option.dedupKey) keys.add(savedRateDedupKey(option.dedupKey))
  }
  return keys
}
