import { apiRequest } from "@workspace/api-client"

export type CompanyLetterhead = {
  name: string
  legalName: string
  website: string
  phone: string
  addressLine1: string
  addressLine2: string
  zip: string
  city: string
  state: string
  country: string
  logoUrl: string | null
}

export async function getCompanyLetterhead(): Promise<CompanyLetterhead> {
  return apiRequest<CompanyLetterhead>("/api/v1/settings/company")
}
