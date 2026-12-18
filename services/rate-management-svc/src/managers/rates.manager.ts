import type { RatesService } from "../services/rates.service"

export class RatesManager {
  constructor(private readonly service: RatesService) {}

  search(input: { origin?: string | null; destination?: string | null }) {
    return this.service.search(input)
  }
}
