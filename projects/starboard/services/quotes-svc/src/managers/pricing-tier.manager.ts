import type {
  PricingTierRecord,
  PricingTierUpdate,
  PricingTierWrite,
} from "../dao/pricing-tier.dao"
import type { PricingTierService } from "../services/pricing-tier.service"

export class PricingTierManager {
  constructor(private readonly service: PricingTierService) {}

  list(orgId: string): Promise<PricingTierRecord[]> {
    return this.service.list(orgId)
  }

  get(orgId: string, id: string): Promise<PricingTierRecord> {
    return this.service.get(orgId, id)
  }

  create(input: PricingTierWrite): Promise<PricingTierRecord> {
    return this.service.create(input)
  }

  update(
    orgId: string,
    id: string,
    patch: PricingTierUpdate
  ): Promise<PricingTierRecord> {
    return this.service.update(orgId, id, patch)
  }

  delete(orgId: string, id: string): Promise<void> {
    return this.service.delete(orgId, id)
  }
}
