import type { RateOffer } from "@workspace/quotes"

import type { RatesDao } from "../dao/rates.dao"

export class RatesService {
  constructor(private readonly dao: RatesDao) {}

  search(input: {
    origin?: string | null
    destination?: string | null
  }): Promise<RateOffer[]> {
    return this.dao.search(input)
  }
}
