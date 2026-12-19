import type { RateOffer } from "@workspace/quotes"

export interface RatesDao {
  search(input: {
    origin?: string | null
    destination?: string | null
  }): Promise<RateOffer[]>
}
