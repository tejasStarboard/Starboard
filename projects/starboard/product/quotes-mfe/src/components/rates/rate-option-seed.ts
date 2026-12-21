import {
  createManualOption,
  seedOptions,
  toDraft,
  type RateOption,
  type RateOptionKind,
} from "@/components/rates/rate-option-model"
import { orderedRateLegs } from "@/lib/quote-legs"
import type { ChargeLine, Leg } from "@/lib/quotes-api"

function kindFromLeg(leg: Leg): RateOptionKind {
  if (
    leg.rateOptionKind === "contract" ||
    leg.rateOptionKind === "spot" ||
    leg.rateOptionKind === "manual" ||
    leg.rateOptionKind === "sourced"
  ) {
    return leg.rateOptionKind
  }
  return leg.carrierNameSnapshot ? "contract" : "manual"
}

function optionFromLeg(
  leg: Leg,
  input: {
    currency: string
    origin?: string | null
    destination?: string | null
  }
): RateOption {
  const drafts = leg.chargeLines.map(toDraft)
  const lines = leg.isRateAlternative
    ? drafts.map((line) => ({ ...line, includedInTotal: true }))
    : drafts
  const carrier = leg.carrierNameSnapshot?.trim() || null
  const label =
    leg.rateOptionLabel?.trim() ||
    carrier ||
    (kindFromLeg(leg) === "manual" ? "Manual" : "Rate")
  return {
    id: leg.id,
    label,
    kind: kindFromLeg(leg),
    carrierName: carrier,
    vendorName: leg.vendorNameSnapshot?.trim() || null,
    vendorCompanyId: leg.vendorCompanyId ?? null,
    origin: input.origin ?? null,
    destination: input.destination ?? null,
    transitDaysMin:
      leg.transitDaysMin != null ? String(leg.transitDaysMin) : "",
    transitDaysMax:
      leg.transitDaysMax != null ? String(leg.transitDaysMax) : "",
    lines,
  }
}

export function seedRateOptions(input: {
  lines: ChargeLine[]
  legs?: Leg[] | null
  currency: string
  origin?: string | null
  destination?: string | null
  carrierName?: string | null
  transitDaysMin?: number | null
  transitDaysMax?: number | null
}): RateOption[] {
  const legs = input.legs ?? []
  const hasPersistedOptions = legs.some(
    (leg) =>
      Boolean(leg.isRateAlternative) ||
      Boolean(leg.rateOptionLabel) ||
      Boolean(leg.rateOptionKind)
  )
  if (!hasPersistedOptions) {
    return seedOptions(input)
  }

  const rateLegs = orderedRateLegs(legs).filter(
    (leg, index) => index === 0 || Boolean(leg.isRateAlternative)
  )
  if (rateLegs.length === 0) {
    return [
      createManualOption({
        currency: input.currency,
        origin: input.origin,
        destination: input.destination,
      }),
    ]
  }
  return rateLegs.map((leg) => optionFromLeg(leg, input))
}
