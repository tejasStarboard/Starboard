/** Shared shape for rate-management / network search hits → charge_line snapshots. */
export type OfferChargeLine = {
  name: string
  kind?: string
  code?: string | null
  currency: string
  buyAmount: number | string
  sellAmount?: number | string | null
  quantity?: number | string | null
  unit?: string | null
  isBaseFreight?: boolean
  sourceChargeId?: string | null
}

export type RateOffer = {
  id: string
  source: "rate" | "network"
  carrierName: string | null
  vendorName: string | null
  origin: string | null
  destination: string | null
  currency: string
  buyAmount: number | string
  transitDaysMin?: number | null
  transitDaysMax?: number | null
  chargeLines: OfferChargeLine[]
}
