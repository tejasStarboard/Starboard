import type { RateOffer } from "@workspace/quotes"

export interface OffersDao {
  search(input: {
    origin?: string | null
    destination?: string | null
  }): Promise<RateOffer[]>
}
