import type { CrmDirectoryService } from "../services/crm-directory.service"
import type { CrmListQuery, CrmWriteInput } from "../services/crm-error"
import type {
  CrmPipelineService,
  LeadConvertInput,
} from "../services/crm-pipeline.service"
import type { CrmSupportService } from "../services/crm-support.service"
import type {
  CrmSourcingService,
  RateReceiveInput,
} from "../services/crm-sourcing.service"

export class CrmManager {
  constructor(
    private readonly directory: CrmDirectoryService,
    private readonly pipeline: CrmPipelineService,
    private readonly support: CrmSupportService,
    private readonly sourcing: CrmSourcingService
  ) {}

  listAccounts(orgId: string, query: CrmListQuery) {
    return this.directory.listAccounts(orgId, query)
  }
  getAccount(orgId: string, id: string) {
    return this.directory.getAccount(orgId, id)
  }
  createAccount(orgId: string, input: CrmWriteInput) {
    return this.directory.createAccount(orgId, input)
  }
  updateAccount(orgId: string, id: string, input: CrmWriteInput) {
    return this.directory.updateAccount(orgId, id, input)
  }
  deactivateAccount(orgId: string, id: string) {
    return this.directory.deactivateAccount(orgId, id)
  }

  listContacts(orgId: string, query: CrmListQuery) {
    return this.directory.listContacts(orgId, query)
  }
  getContact(orgId: string, id: string) {
    return this.directory.getContact(orgId, id)
  }
  createContact(orgId: string, input: CrmWriteInput) {
    return this.directory.createContact(orgId, input)
  }
  updateContact(orgId: string, id: string, input: CrmWriteInput) {
    return this.directory.updateContact(orgId, id, input)
  }
  deactivateContact(orgId: string, id: string) {
    return this.directory.deactivateContact(orgId, id)
  }

  listActivities(orgId: string, query: CrmListQuery) {
    return this.directory.listActivities(orgId, query)
  }
  getActivity(orgId: string, id: string) {
    return this.directory.getActivity(orgId, id)
  }
  createActivity(orgId: string, input: CrmWriteInput) {
    return this.directory.createActivity(orgId, input)
  }
  updateActivity(orgId: string, id: string, input: CrmWriteInput) {
    return this.directory.updateActivity(orgId, id, input)
  }
  deactivateActivity(orgId: string, id: string) {
    return this.directory.deactivateActivity(orgId, id)
  }
  search(orgId: string, q: string) {
    return this.directory.search(orgId, q)
  }

  listLeads(orgId: string, query: CrmListQuery) {
    return this.pipeline.listLeads(orgId, query)
  }
  getLead(orgId: string, id: string) {
    return this.pipeline.getLead(orgId, id)
  }
  createLead(orgId: string, input: CrmWriteInput) {
    return this.pipeline.createLead(orgId, input)
  }
  updateLead(orgId: string, id: string, input: CrmWriteInput) {
    return this.pipeline.updateLead(orgId, id, input)
  }
  deactivateLead(orgId: string, id: string) {
    return this.pipeline.deactivateLead(orgId, id)
  }
  convertLead(orgId: string, id: string, input: LeadConvertInput) {
    return this.pipeline.convertLead(orgId, id, input)
  }

  listOpportunities(orgId: string, query: CrmListQuery) {
    return this.pipeline.listOpportunities(orgId, query)
  }
  getOpportunity(orgId: string, id: string) {
    return this.pipeline.getOpportunity(orgId, id)
  }
  createOpportunity(orgId: string, input: CrmWriteInput) {
    return this.pipeline.createOpportunity(orgId, input)
  }
  updateOpportunity(orgId: string, id: string, input: CrmWriteInput) {
    return this.pipeline.updateOpportunity(orgId, id, input)
  }
  deactivateOpportunity(orgId: string, id: string) {
    return this.pipeline.deactivateOpportunity(orgId, id)
  }
  createQuotePayload(orgId: string, id: string) {
    return this.pipeline.createQuotePayload(orgId, id)
  }
  linkQuote(orgId: string, id: string, quoteId: string) {
    return this.pipeline.linkQuote(orgId, id, quoteId)
  }

  listCases(orgId: string, query: CrmListQuery) {
    return this.support.listCases(orgId, query)
  }
  getCase(orgId: string, id: string) {
    return this.support.getCase(orgId, id)
  }
  createCase(orgId: string, input: CrmWriteInput) {
    return this.support.createCase(orgId, input)
  }
  updateCase(orgId: string, id: string, input: CrmWriteInput) {
    return this.support.updateCase(orgId, id, input)
  }
  deactivateCase(orgId: string, id: string) {
    return this.support.deactivateCase(orgId, id)
  }

  listCampaigns(orgId: string, query: CrmListQuery) {
    return this.support.listCampaigns(orgId, query)
  }
  getCampaign(orgId: string, id: string) {
    return this.support.getCampaign(orgId, id)
  }
  createCampaign(orgId: string, input: CrmWriteInput) {
    return this.support.createCampaign(orgId, input)
  }
  updateCampaign(orgId: string, id: string, input: CrmWriteInput) {
    return this.support.updateCampaign(orgId, id, input)
  }
  deactivateCampaign(orgId: string, id: string) {
    return this.support.deactivateCampaign(orgId, id)
  }
  listMembers(orgId: string, campaignId: string) {
    return this.support.listMembers(orgId, campaignId)
  }
  addMember(
    orgId: string,
    campaignId: string,
    memberKind: string,
    memberId: string
  ) {
    return this.support.addMember(orgId, campaignId, memberKind, memberId)
  }
  removeMember(orgId: string, campaignId: string, memberId: string) {
    return this.support.removeMember(orgId, campaignId, memberId)
  }

  listRateRequests(orgId: string, query: CrmListQuery) {
    return this.sourcing.listRateRequests(orgId, query)
  }
  getRateRequest(orgId: string, id: string) {
    return this.sourcing.getRateRequest(orgId, id)
  }
  createRateRequest(orgId: string, input: CrmWriteInput) {
    return this.sourcing.createRateRequest(orgId, input)
  }
  updateRateRequest(orgId: string, id: string, input: CrmWriteInput) {
    return this.sourcing.updateRateRequest(orgId, id, input)
  }
  deactivateRateRequest(orgId: string, id: string) {
    return this.sourcing.deactivateRateRequest(orgId, id)
  }
  receiveRateRequest(orgId: string, id: string, input: RateReceiveInput) {
    return this.sourcing.receive(orgId, id, input)
  }
  applyRateRequest(orgId: string, id: string, quoteId?: string | null) {
    return this.sourcing.applyToQuote(orgId, id, quoteId)
  }
}
