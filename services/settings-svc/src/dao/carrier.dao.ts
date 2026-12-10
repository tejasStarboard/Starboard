export type CarrierCatalogRecord = {
  id: string
  slug: string
  name: string
  type: string
  sortOrder: number
  isActive: boolean
}

export type OrganizationCarrierCredentialRecord = {
  id: string
  organizationId: string
  carrierId: string
  vaultPath: string
  configuredAt: Date | null
  updatedByUserId: string | null
}

export type CarrierWithOrgCredential = CarrierCatalogRecord & {
  credential: OrganizationCarrierCredentialRecord | null
}

export type UpsertOrganizationCarrierCredentialInput = {
  organizationId: string
  carrierId: string
  vaultPath: string
  configuredAt: Date
  updatedByUserId: string
}

export interface CarrierDao {
  listActiveWithOrgCredentials(
    organizationId: string
  ): Promise<CarrierWithOrgCredential[]>
  getActiveBySlug(slug: string): Promise<CarrierCatalogRecord | null>
  getOrgCredential(
    organizationId: string,
    carrierId: string
  ): Promise<OrganizationCarrierCredentialRecord | null>
  upsertOrgCredential(
    input: UpsertOrganizationCarrierCredentialInput
  ): Promise<OrganizationCarrierCredentialRecord>
  deleteOrgCredential(
    organizationId: string,
    carrierId: string
  ): Promise<OrganizationCarrierCredentialRecord | null>
}
