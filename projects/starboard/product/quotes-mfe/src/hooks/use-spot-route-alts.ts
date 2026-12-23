import { useQueries } from "@tanstack/react-query"
import { useMemo } from "react"

import { looksLikeLocationCode } from "@/lib/freight/lane-route-stops"
import { quoteKeys } from "@/lib/quote-query-keys"
import type { RateOffer } from "@/lib/quotes-api.types"
import { resolveViaPort } from "@/lib/spot-rate-search"
import {
  laneViaValues,
  spotRouteMatchesLane,
  spotViaPorts,
  type ResolvedViaPort,
} from "@/lib/spot-via-match"

const NO_ALTS: ReadonlySet<string> = new Set()

function viaKey(via: ResolvedViaPort): string {
  return `${via.code ?? ""}\u001f${via.name}`
}

function laneViaPort(value: string): ResolvedViaPort {
  return {
    name: value,
    code: looksLikeLocationCode(value) ? value : null,
  }
}

function uniqueVias(
  originVia: string | null,
  destinationVia: string | null,
  offers: readonly RateOffer[]
): ResolvedViaPort[] {
  const seen = new Set<string>()
  const vias: ResolvedViaPort[] = []
  function add(via: ResolvedViaPort) {
    const key = viaKey(via)
    if (seen.has(key)) return
    seen.add(key)
    vias.push(via)
  }
  for (const value of laneViaValues(originVia, destinationVia)) {
    add(laneViaPort(value))
  }
  for (const offer of offers) {
    if (!offer.live) continue
    for (const via of spotViaPorts(offer.live)) add(via)
  }
  return vias
}

/** Live spot ids whose vias do not match the lane route. */
export function useSpotRouteAlts(
  offers: readonly RateOffer[],
  originVia: string | null,
  destinationVia: string | null
): ReadonlySet<string> {
  const liveOffers = useMemo(
    () => offers.filter((offer) => offer.live),
    [offers]
  )
  const vias = useMemo(
    () => uniqueVias(originVia, destinationVia, liveOffers),
    [destinationVia, liveOffers, originVia]
  )
  const queries = useQueries({
    queries: vias.map((via) => ({
      queryKey: quoteKeys.portCode(viaKey(via)),
      queryFn: () => resolveViaPort(via.name, via.code),
    })),
  })

  if (liveOffers.length === 0 || queries.some((query) => query.isPending)) {
    return NO_ALTS
  }

  const resolved = new Map<string, ResolvedViaPort>()
  vias.forEach((via, index) => {
    resolved.set(viaKey(via), queries[index]?.data ?? via)
  })
  const resolve = (via: ResolvedViaPort) => resolved.get(viaKey(via)) ?? via
  const laneVias = laneViaValues(originVia, destinationVia).map((value) =>
    resolve(laneViaPort(value))
  )
  const alts = new Set<string>()
  for (const offer of liveOffers) {
    const spotVias = spotViaPorts(offer.live!).map(resolve)
    if (!spotRouteMatchesLane(laneVias, spotVias)) alts.add(offer.id)
  }
  return alts
}
