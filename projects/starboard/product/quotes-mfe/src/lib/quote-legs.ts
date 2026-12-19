import type { Lane, Leg } from "@/lib/quotes-api.types"

export function isRateAlternativeLeg(leg: {
  isRateAlternative?: boolean | null
}): boolean {
  return Boolean(leg.isRateAlternative)
}

export function primaryLeg(legs: Leg[] | undefined | null): Leg | null {
  if (!legs?.length) return null
  return legs.find((leg) => !isRateAlternativeLeg(leg)) ?? legs[0] ?? null
}

export function primaryChargeLines(lane: Lane | null | undefined) {
  return primaryLeg(lane?.legs)?.chargeLines ?? []
}

export function orderedRateLegs(legs: Leg[]): Leg[] {
  const sorted = [...legs].sort((a, b) => a.sortOrder - b.sortOrder)
  const primary = primaryLeg(sorted)
  if (!primary) return sorted
  return [primary, ...sorted.filter((leg) => leg.id !== primary.id)]
}
