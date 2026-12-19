export const CHARGE_LINE_KINDS = [
  "freight",
  "surcharge",
  "accessorial",
  "fee",
  "tax",
  "other",
] as const

export type ChargeLineKind = (typeof CHARGE_LINE_KINDS)[number]

export const CALC_METHODS = ["flat", "per_unit", "percent"] as const

export type CalcMethod = (typeof CALC_METHODS)[number]

/** Freight charge line before rating. Quantity meaning comes from the unit. */
export type ChargeLineInput = {
  currency: string
  buyAmount: number | null
  sellAmount: number | null
  quantity: number | null
  calcMethod: string
  includedInTotal: boolean
}
