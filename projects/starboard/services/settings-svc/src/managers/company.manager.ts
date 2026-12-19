import type { CompanyUpdate } from "../dao/company.dao"
import type { CompanyService, CompanyView } from "../services/company.service"

export class CompanyManager {
  constructor(private readonly companyService: CompanyService) {}

  getCompany(organizationId: string): Promise<CompanyView | null> {
    return this.companyService.getCompany(organizationId)
  }

  updateCompany(
    organizationId: string,
    patch: CompanyUpdate
  ): Promise<CompanyView> {
    return this.companyService.updateCompany(organizationId, patch)
  }

  uploadLogo(input: {
    organizationId: string
    bytes: Uint8Array
    contentType: string
  }): Promise<CompanyView> {
    return this.companyService.uploadLogo(input)
  }

  removeLogo(organizationId: string): Promise<CompanyView> {
    return this.companyService.removeLogo(organizationId)
  }
}
