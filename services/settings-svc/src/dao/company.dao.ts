export type CompanyRecord = {
  id: string
  name: string
  slug: string
  legalName: string | null
  website: string | null
  phone: string | null
  taxId: string | null
  addressLine1: string | null
  addressLine2: string | null
  zip: string | null
  city: string | null
  state: string | null
  country: string | null
  logo: string | null
}

export type CompanyUpdate = {
  name?: string
  legalName?: string | null
  website?: string | null
  phone?: string | null
  taxId?: string | null
  addressLine1?: string | null
  addressLine2?: string | null
  zip?: string | null
  city?: string | null
  state?: string | null
  country?: string | null
}

export interface CompanyDao {
  getById(organizationId: string): Promise<CompanyRecord | null>
  update(
    organizationId: string,
    patch: CompanyUpdate
  ): Promise<CompanyRecord | null>
  setLogo(
    organizationId: string,
    logo: string | null
  ): Promise<CompanyRecord | null>
}
