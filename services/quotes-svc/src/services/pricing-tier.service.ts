import type {
  PricingTierDao,
  PricingTierRecord,
  PricingTierUpdate,
  PricingTierWrite,
} from "../dao/pricing-tier.dao"

export class PricingTierServiceError extends Error {
  constructor(
    readonly code: "not_found" | "conflict" | "invalid",
    message: string
  ) {
    super(message)
    this.name = "PricingTierServiceError"
  }
}

export class PricingTierService {
  constructor(private readonly dao: PricingTierDao) {}

  list(orgId: string): Promise<PricingTierRecord[]> {
    return this.dao.listByOrg(orgId)
  }

  async get(orgId: string, id: string): Promise<PricingTierRecord> {
    const row = await this.dao.getById(orgId, id)
    if (!row) {
      throw new PricingTierServiceError("not_found", "Pricing tier not found")
    }
    return row
  }

  create(input: PricingTierWrite): Promise<PricingTierRecord> {
    return this.dao.create(input)
  }

  async update(
    orgId: string,
    id: string,
    patch: PricingTierUpdate
  ): Promise<PricingTierRecord> {
    const row = await this.dao.update(orgId, id, patch)
    if (!row) {
      throw new PricingTierServiceError("not_found", "Pricing tier not found")
    }
    return row
  }

  async delete(orgId: string, id: string): Promise<void> {
    const ok = await this.dao.delete(orgId, id)
    if (!ok) {
      throw new PricingTierServiceError("not_found", "Pricing tier not found")
    }
  }
}
