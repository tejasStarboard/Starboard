import {
  FREIGHT_CRM_PACK_ID,
  emptyFreightAccountDetails,
  type CrmLeadRecord,
  type CrmOpportunityRecord,
} from "@workspace/crm"
import {
  isLeadStatus,
  isOpportunityStage,
  isOpportunityStatus,
} from "@workspace/crm-kernel"

import { asJson, mapLead, mapOpportunity, textOrNull } from "../crm-map"
import type { CrmPipelineDao } from "../dao/crm-pipeline.dao"
import {
  CrmServiceError,
  type CrmListQuery,
  type CrmWriteInput,
} from "./crm-error"
import type { CrmDirectoryService } from "./crm-directory.service"
import type { PackCatalogService } from "./pack-catalog.service"

export type LeadConvertInput = {
  accountId?: string | null
  contactId?: string | null
  opportunityName?: string
  createOpportunity?: boolean
}

export type QuoteCreatePayload = {
  subject: string
  customerCompanyId: string | null
  customerNameSnapshot: string
  customerEmailSnapshot: string | null
}

export class CrmPipelineService {
  constructor(
    private readonly pipeline: CrmPipelineDao,
    private readonly accounts: CrmDirectoryService,
    private readonly packs: PackCatalogService
  ) {}

  async listLeads(orgId: string, query: CrmListQuery = {}) {
    await this.packs.ensureFreightInstalled(orgId)
    return (await this.pipeline.listLeads(orgId, query)).map(mapLead)
  }

  async getLead(orgId: string, id: string): Promise<CrmLeadRecord> {
    const row = await this.pipeline.getLead(orgId, id)
    if (!row) throw new CrmServiceError("not_found", "Lead not found")
    return mapLead(row)
  }

  async createLead(
    orgId: string,
    input: CrmWriteInput
  ): Promise<CrmLeadRecord> {
    await this.packs.ensureFreightInstalled(orgId)
    const row = await this.pipeline.createLead({
      orgId,
      packId: FREIGHT_CRM_PACK_ID,
      name: input.name?.trim() || "Untitled lead",
      companyName: textOrNull(input.companyName),
      email: textOrNull(input.email),
      phone: textOrNull(input.phone),
      status: this.parseLeadStatus(input.status) ?? "new",
      isActive: input.isActive ?? true,
      details: asJson(input.details ?? {}),
    })
    return mapLead(row)
  }

  async updateLead(
    orgId: string,
    id: string,
    input: CrmWriteInput
  ): Promise<CrmLeadRecord> {
    await this.getLead(orgId, id)
    const row = await this.pipeline.updateLead(orgId, id, {
      name: input.name?.trim() || undefined,
      companyName:
        input.companyName === undefined
          ? undefined
          : textOrNull(input.companyName),
      email: input.email === undefined ? undefined : textOrNull(input.email),
      phone: input.phone === undefined ? undefined : textOrNull(input.phone),
      status: this.parseLeadStatus(input.status),
      isActive:
        typeof input.isActive === "boolean" ? input.isActive : undefined,
      details: input.details === undefined ? undefined : asJson(input.details),
    })
    if (!row) throw new CrmServiceError("not_found", "Lead not found")
    return mapLead(row)
  }

  async deactivateLead(orgId: string, id: string): Promise<void> {
    await this.updateLead(orgId, id, { isActive: false })
  }

  async convertLead(
    orgId: string,
    id: string,
    input: LeadConvertInput = {}
  ): Promise<{
    lead: CrmLeadRecord
    accountId: string
    contactId: string
    opportunityId: string | null
  }> {
    const lead = await this.getLead(orgId, id)
    if (lead.status === "converted") {
      throw new CrmServiceError("invalid", "Lead is already converted")
    }

    let accountId = input.accountId?.trim() || null
    if (accountId) {
      await this.accounts.getAccount(orgId, accountId)
    } else {
      const created = await this.accounts.createAccount(orgId, {
        name: lead.companyName || lead.name,
        details: emptyFreightAccountDetails(),
      })
      accountId = created.id
    }

    let contactId = input.contactId?.trim() || null
    if (contactId) {
      await this.accounts.getContact(orgId, contactId)
    } else {
      const created = await this.accounts.createContact(orgId, {
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        accountId,
      })
      contactId = created.id
    }

    let opportunityId: string | null = null
    if (input.createOpportunity !== false) {
      const opportunity = await this.createOpportunity(orgId, {
        name: input.opportunityName?.trim() || `${lead.name} opportunity`,
        accountId,
        contactId,
        stage: "qualifying",
      })
      opportunityId = opportunity.id
    }

    const row = await this.pipeline.updateLead(orgId, id, {
      status: "converted",
      convertedAccountId: accountId,
      convertedContactId: contactId,
      convertedOpportunityId: opportunityId,
    })
    if (!row) throw new CrmServiceError("not_found", "Lead not found")
    return {
      lead: mapLead(row),
      accountId,
      contactId,
      opportunityId,
    }
  }

  async listOpportunities(orgId: string, query: CrmListQuery = {}) {
    await this.packs.ensureFreightInstalled(orgId)
    return (await this.pipeline.listOpportunities(orgId, query)).map(
      mapOpportunity
    )
  }

  async getOpportunity(
    orgId: string,
    id: string
  ): Promise<CrmOpportunityRecord> {
    const row = await this.pipeline.getOpportunity(orgId, id)
    if (!row) throw new CrmServiceError("not_found", "Opportunity not found")
    return mapOpportunity(row)
  }

  async createOpportunity(
    orgId: string,
    input: CrmWriteInput
  ): Promise<CrmOpportunityRecord> {
    await this.packs.ensureFreightInstalled(orgId)
    if (input.accountId) await this.accounts.getAccount(orgId, input.accountId)
    if (input.contactId) await this.accounts.getContact(orgId, input.contactId)
    const stage = this.parseStage(input.stage) ?? "prospecting"
    const row = await this.pipeline.createOpportunity({
      orgId,
      packId: FREIGHT_CRM_PACK_ID,
      accountId: input.accountId ?? null,
      contactId: input.contactId ?? null,
      name: input.name?.trim() || "Untitled opportunity",
      stage,
      amount: textOrNull(input.amount),
      currency: input.currency?.trim() || "USD",
      quoteId: input.quoteId ?? null,
      status: this.statusFromStage(stage),
      isActive: input.isActive ?? true,
      details: asJson(input.details ?? {}),
    })
    return mapOpportunity(row)
  }

  async updateOpportunity(
    orgId: string,
    id: string,
    input: CrmWriteInput
  ): Promise<CrmOpportunityRecord> {
    await this.getOpportunity(orgId, id)
    const stage = this.parseStage(input.stage)
    const row = await this.pipeline.updateOpportunity(orgId, id, {
      accountId: input.accountId === undefined ? undefined : input.accountId,
      contactId: input.contactId === undefined ? undefined : input.contactId,
      name: input.name?.trim() || undefined,
      stage,
      amount: input.amount === undefined ? undefined : textOrNull(input.amount),
      currency: input.currency?.trim() || undefined,
      quoteId: input.quoteId === undefined ? undefined : input.quoteId,
      status:
        this.parseOpportunityStatus(input.status) ??
        (stage ? this.statusFromStage(stage) : undefined),
      isActive:
        typeof input.isActive === "boolean" ? input.isActive : undefined,
      details: input.details === undefined ? undefined : asJson(input.details),
    })
    if (!row) throw new CrmServiceError("not_found", "Opportunity not found")
    return mapOpportunity(row)
  }

  async deactivateOpportunity(orgId: string, id: string): Promise<void> {
    await this.updateOpportunity(orgId, id, { isActive: false })
  }

  async createQuotePayload(
    orgId: string,
    id: string
  ): Promise<{
    opportunity: CrmOpportunityRecord
    quoteCreate: QuoteCreatePayload
  }> {
    const opportunity = await this.getOpportunity(orgId, id)
    const account = opportunity.accountId
      ? await this.accounts.getAccount(orgId, opportunity.accountId)
      : null
    const contact = opportunity.contactId
      ? await this.accounts.getContact(orgId, opportunity.contactId)
      : null
    return {
      opportunity,
      quoteCreate: {
        subject: opportunity.name,
        customerCompanyId: account?.id ?? null,
        customerNameSnapshot: account?.name || opportunity.name,
        customerEmailSnapshot: contact?.email ?? null,
      },
    }
  }

  async linkQuote(
    orgId: string,
    id: string,
    quoteId: string
  ): Promise<CrmOpportunityRecord> {
    return this.updateOpportunity(orgId, id, {
      quoteId,
      stage: "quoting",
    })
  }

  private parseLeadStatus(value: string | undefined) {
    if (value == null || value === "") return undefined
    if (!isLeadStatus(value)) {
      throw new CrmServiceError("invalid", "Unknown lead status")
    }
    return value
  }

  private parseStage(value: string | undefined) {
    if (value == null || value === "") return undefined
    if (!isOpportunityStage(value)) {
      throw new CrmServiceError("invalid", "Unknown opportunity stage")
    }
    return value
  }

  private parseOpportunityStatus(value: string | undefined) {
    if (value == null || value === "") return undefined
    if (!isOpportunityStatus(value)) {
      throw new CrmServiceError("invalid", "Unknown opportunity status")
    }
    return value
  }

  private statusFromStage(stage: string) {
    if (stage === "won") return "won" as const
    if (stage === "lost") return "lost" as const
    return "open" as const
  }
}
