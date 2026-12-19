import type { OffersService } from "../services/offers.service"

export class OffersManager {
  constructor(private readonly service: OffersService) {}

  search(input: { origin?: string | null; destination?: string | null }) {
    return this.service.search(input)
  }
}
