import type { Session } from "@workspace/auth"

import type {
  OrganizationSummary,
  OrgService,
} from "../services/org.service"

export class OrgManager {
  constructor(private readonly orgService: OrgService) {}

  listForUser(userId: string): Promise<OrganizationSummary[]> {
    return this.orgService.listForUser(userId)
  }

  create(
    headers: Headers,
    input: { name: string; userId: string }
  ): Promise<{ organization: OrganizationSummary; session: Session }> {
    return this.orgService.create(headers, input)
  }

  setActiveOrganization(
    headers: Headers,
    input: { userId: string; organizationId: string }
  ): Promise<Session> {
    return this.orgService.setActiveOrganization(headers, input)
  }

  listPermissions(input: {
    userId: string
    organizationId: string
    memberId?: string | null
  }): Promise<string[]> {
    return this.orgService.listPermissions(input)
  }

  getPermissionsSnapshot(input: {
    userId: string
    organizationId: string
    memberId?: string | null
  }) {
    return this.orgService.getPermissionsSnapshot(input)
  }

  getPermissionsEtag(input: {
    userId: string
    organizationId: string
    memberId?: string | null
  }) {
    return this.orgService.getPermissionsEtag(input)
  }
}
