import type { OffersDao } from "../dao/offers.dao"

export class OffersService {
  constructor(private readonly dao: OffersDao) {}

  search(input: { origin?: string | null; destination?: string | null }) {
    return this.dao.search(input)
  }
}
