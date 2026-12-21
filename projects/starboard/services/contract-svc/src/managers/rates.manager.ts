import type { FlattenedRateRow } from "@workspace/contract"
import type { RateOffer } from "@workspace/quotes"

import type { RateListQuery, RatesService } from "../services/rates.service"

export class RatesManager {
  constructor(private readonly service: RatesService) {}

  listRates(orgId: string, query: RateListQuery): Promise<FlattenedRateRow[]> {
    return this.service.listRates(orgId, query)
  }

  search(
    orgId: string,
    input: { origin?: string | null; destination?: string | null }
  ): Promise<RateOffer[]> {
    return this.service.search(orgId, input)
  }
}
