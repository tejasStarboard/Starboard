/** Default when no org tier exists (matches starboard DEFAULT_MARGIN_MULTIPLIER). */
export const DEFAULT_MARGIN_PCT = 10

export type MarginMode = "percentage" | "amount"

export type MarginDial = {
  mode: MarginMode
  value: number
}

export type PricingTierConstraints = {
  marginMode: string
  marginValue: number
  minMarginPct: number | null
  maxMarginPct: number | null
}

export type AppliedLinePricing = {
  buy: number
  sell: number
  dial: MarginDial
  marginSource: "tier" | "user" | "manual"
}

export function normalizeMarginMode(
  mode: string | null | undefined
): MarginMode {
  return mode === "amount" ? "amount" : "percentage"
}

/** Derive sell from buy using a margin dial. */
export function applySellFromBuy(buy: number, dial: MarginDial): number {
  if (!Number.isFinite(buy) || buy < 0) return 0
  if (dial.mode === "amount") {
    return roundMoney(buy + dial.value)
  }
  // percentage: value is percent points (10 => +10% of buy)
  return roundMoney(buy * (1 + dial.value / 100))
}

/** Clamp sell so margin% of sell stays within tier min/max when set. */
export function clampSellToTier(
  buy: number,
  sell: number,
  constraints: Pick<PricingTierConstraints, "minMarginPct" | "maxMarginPct">
): number {
  if (sell <= 0 && buy <= 0) return 0
  let next = sell

  if (
    constraints.minMarginPct != null &&
    Number.isFinite(constraints.minMarginPct)
  ) {
    const minSell = buy / (1 - constraints.minMarginPct / 100)
    if (Number.isFinite(minSell) && next < minSell) next = minSell
  }

  if (
    constraints.maxMarginPct != null &&
    Number.isFinite(constraints.maxMarginPct)
  ) {
    // margin% of sell = (sell-buy)/sell; max means sell must be at most buy/(1-max/100)
    const denom = 1 - constraints.maxMarginPct / 100
    if (denom > 0) {
      const maxSell = buy / denom
      if (Number.isFinite(maxSell) && next > maxSell) next = maxSell
    }
  }

  return roundMoney(next)
}

/** Seed dial from a tier, or the 10% product default. */
export function seedDialFromTier(
  tier: PricingTierConstraints | null | undefined
): MarginDial {
  if (!tier) {
    return { mode: "percentage", value: DEFAULT_MARGIN_PCT }
  }
  return {
    mode: normalizeMarginMode(tier.marginMode),
    value: Number.isFinite(tier.marginValue)
      ? tier.marginValue
      : DEFAULT_MARGIN_PCT,
  }
}

/** Apply tier dial to a buy amount and clamp to tier bounds. */
export function applyTierToBuy(
  buy: number,
  tier: PricingTierConstraints | null | undefined
): AppliedLinePricing {
  const dial = seedDialFromTier(tier)
  const rawSell = applySellFromBuy(buy, dial)
  const sell = tier ? clampSellToTier(buy, rawSell, tier) : rawSell
  return {
    buy,
    sell,
    dial,
    marginSource: "tier",
  }
}

export function marginPctOfSell(buy: number, sell: number): number | null {
  if (sell === 0) return null
  return ((sell - buy) / sell) * 100
}

export function roundMoney(value: number): number {
  return Math.round(value * 10000) / 10000
}
