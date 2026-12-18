export type PricingTierRecord = {
  id: string
  orgId: string
  name: string
  isGlobalDefault: boolean
  marginMode: string
  marginValue: string
  minMarginPct: string | null
  maxMarginPct: string | null
  currency: string
  createdAt: Date
  updatedAt: Date
}

export type PricingTierWrite = {
  orgId: string
  name: string
  isGlobalDefault?: boolean
  marginMode?: string
  marginValue?: string
  minMarginPct?: string | null
  maxMarginPct?: string | null
  currency?: string
}

export type PricingTierUpdate = {
  name?: string
  isGlobalDefault?: boolean
  marginMode?: string
  marginValue?: string
  minMarginPct?: string | null
  maxMarginPct?: string | null
  currency?: string
}

export interface PricingTierDao {
  listByOrg(orgId: string): Promise<PricingTierRecord[]>
  getById(orgId: string, id: string): Promise<PricingTierRecord | null>
  getDefault(orgId: string): Promise<PricingTierRecord | null>
  create(input: PricingTierWrite): Promise<PricingTierRecord>
  update(
    orgId: string,
    id: string,
    patch: PricingTierUpdate
  ): Promise<PricingTierRecord | null>
  delete(orgId: string, id: string): Promise<boolean>
}
