import {
  FREIGHT_CRM_PACK_ID,
  type CrmCampaignMemberRecord,
  type CrmCampaignRecord,
  type CrmCaseRecord,
} from "@workspace/crm"
import {
  isCampaignMemberKind,
  isCampaignStatus,
  isCaseStatus,
} from "@workspace/crm-kernel"

import { asJson, mapCampaign, mapCampaignMember, mapCase } from "../crm-map"
import type { CrmSupportDao } from "../dao/crm-support.dao"
import {
  CrmServiceError,
  type CrmListQuery,
  type CrmWriteInput,
} from "./crm-error"
import type { CrmDirectoryService } from "./crm-directory.service"
import type { PackCatalogService } from "./pack-catalog.service"

export class CrmSupportService {
  constructor(
    private readonly support: CrmSupportDao,
    private readonly accounts: CrmDirectoryService,
    private readonly packs: PackCatalogService
  ) {}

  async listCases(orgId: string, query: CrmListQuery = {}) {
    await this.packs.ensureFreightInstalled(orgId)
    return (await this.support.listCases(orgId, query)).map(mapCase)
  }

  async getCase(orgId: string, id: string): Promise<CrmCaseRecord> {
    const row = await this.support.getCase(orgId, id)
    if (!row) throw new CrmServiceError("not_found", "Case not found")
    return mapCase(row)
  }

  async createCase(
    orgId: string,
    input: CrmWriteInput
  ): Promise<CrmCaseRecord> {
    await this.packs.ensureFreightInstalled(orgId)
    if (input.accountId) await this.accounts.getAccount(orgId, input.accountId)
    if (input.contactId) await this.accounts.getContact(orgId, input.contactId)
    const row = await this.support.createCase({
      orgId,
      packId: FREIGHT_CRM_PACK_ID,
      accountId: input.accountId ?? null,
      contactId: input.contactId ?? null,
      subject: input.subject?.trim() || input.name?.trim() || "Untitled case",
      status: this.parseCaseStatus(input.status) ?? "new",
      isActive: input.isActive ?? true,
      details: asJson(input.details ?? {}),
    })
    return mapCase(row)
  }

  async updateCase(
    orgId: string,
    id: string,
    input: CrmWriteInput
  ): Promise<CrmCaseRecord> {
    await this.getCase(orgId, id)
    const row = await this.support.updateCase(orgId, id, {
      accountId: input.accountId === undefined ? undefined : input.accountId,
      contactId: input.contactId === undefined ? undefined : input.contactId,
      subject: input.subject?.trim() || input.name?.trim() || undefined,
      status: this.parseCaseStatus(input.status),
      isActive:
        typeof input.isActive === "boolean" ? input.isActive : undefined,
      details: input.details === undefined ? undefined : asJson(input.details),
    })
    if (!row) throw new CrmServiceError("not_found", "Case not found")
    return mapCase(row)
  }

  async deactivateCase(orgId: string, id: string): Promise<void> {
    await this.updateCase(orgId, id, { isActive: false })
  }

  async listCampaigns(orgId: string, query: CrmListQuery = {}) {
    await this.packs.ensureFreightInstalled(orgId)
    return (await this.support.listCampaigns(orgId, query)).map(mapCampaign)
  }

  async getCampaign(orgId: string, id: string): Promise<CrmCampaignRecord> {
    const row = await this.support.getCampaign(orgId, id)
    if (!row) throw new CrmServiceError("not_found", "Campaign not found")
    return mapCampaign(row)
  }

  async createCampaign(
    orgId: string,
    input: CrmWriteInput
  ): Promise<CrmCampaignRecord> {
    await this.packs.ensureFreightInstalled(orgId)
    const row = await this.support.createCampaign({
      orgId,
      packId: FREIGHT_CRM_PACK_ID,
      name: input.name?.trim() || "Untitled campaign",
      status: this.parseCampaignStatus(input.status) ?? "planned",
      isActive: input.isActive ?? true,
      details: asJson(input.details ?? {}),
    })
    return mapCampaign(row)
  }

  async updateCampaign(
    orgId: string,
    id: string,
    input: CrmWriteInput
  ): Promise<CrmCampaignRecord> {
    await this.getCampaign(orgId, id)
    const row = await this.support.updateCampaign(orgId, id, {
      name: input.name?.trim() || undefined,
      status: this.parseCampaignStatus(input.status),
      isActive:
        typeof input.isActive === "boolean" ? input.isActive : undefined,
      details: input.details === undefined ? undefined : asJson(input.details),
    })
    if (!row) throw new CrmServiceError("not_found", "Campaign not found")
    return mapCampaign(row)
  }

  async deactivateCampaign(orgId: string, id: string): Promise<void> {
    await this.updateCampaign(orgId, id, { isActive: false })
  }

  async listMembers(
    orgId: string,
    campaignId: string
  ): Promise<CrmCampaignMemberRecord[]> {
    await this.getCampaign(orgId, campaignId)
    return (await this.support.listMembers(orgId, campaignId)).map(
      mapCampaignMember
    )
  }

  async addMember(
    orgId: string,
    campaignId: string,
    memberKind: string,
    memberId: string
  ): Promise<CrmCampaignMemberRecord> {
    await this.getCampaign(orgId, campaignId)
    if (!isCampaignMemberKind(memberKind)) {
      throw new CrmServiceError("invalid", "Unknown campaign member kind")
    }
    const row = await this.support.addMember({
      orgId,
      campaignId,
      memberKind,
      memberId,
    })
    if (row) return mapCampaignMember(row)
    const existing = (await this.support.listMembers(orgId, campaignId)).find(
      (item) => item.memberKind === memberKind && item.memberId === memberId
    )
    if (!existing) {
      throw new CrmServiceError("invalid", "Could not add campaign member")
    }
    return mapCampaignMember(existing)
  }

  async removeMember(
    orgId: string,
    campaignId: string,
    memberId: string
  ): Promise<void> {
    await this.getCampaign(orgId, campaignId)
    const removed = await this.support.removeMember(orgId, campaignId, memberId)
    if (!removed) {
      throw new CrmServiceError("not_found", "Campaign member not found")
    }
  }

  private parseCaseStatus(value: string | undefined) {
    if (value == null || value === "") return undefined
    if (!isCaseStatus(value)) {
      throw new CrmServiceError("invalid", "Unknown case status")
    }
    return value
  }

  private parseCampaignStatus(value: string | undefined) {
    if (value == null || value === "") return undefined
    if (!isCampaignStatus(value)) {
      throw new CrmServiceError("invalid", "Unknown campaign status")
    }
    return value
  }
}
