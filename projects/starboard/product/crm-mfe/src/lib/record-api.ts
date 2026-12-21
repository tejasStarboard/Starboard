import type { CrmBrowseKind } from "./object-config"
import {
  createAccount,
  createActivity,
  createCampaign,
  createCase,
  createContact,
  createLead,
  createOpportunity,
  createRateRequest,
  deactivateAccount,
  deactivateActivity,
  deactivateCampaign,
  deactivateCase,
  deactivateContact,
  deactivateLead,
  deactivateOpportunity,
  deactivateRateRequest,
  getAccount,
  getActivity,
  getCampaign,
  getCase,
  getContact,
  getLead,
  getOpportunity,
  getRateRequest,
  listAccounts,
  listActivities,
  listCampaigns,
  listCases,
  listContacts,
  listLeads,
  listOpportunities,
  listRateRequests,
  updateAccount,
  updateActivity,
  updateCampaign,
  updateCase,
  updateContact,
  updateLead,
  updateOpportunity,
  updateRateRequest,
  type CrmListFilters,
  type CrmWrite,
} from "./crm-api"

export async function listRecords(
  kind: CrmBrowseKind,
  filters: CrmListFilters
) {
  switch (kind) {
    case "account":
      return listAccounts(filters)
    case "contact":
      return listContacts(filters)
    case "lead":
      return listLeads(filters)
    case "opportunity":
      return listOpportunities(filters)
    case "activity":
      return listActivities(filters)
    case "case":
      return listCases(filters)
    case "campaign":
      return listCampaigns(filters)
    case "rate_request":
      return listRateRequests(filters)
  }
}

export async function getRecord(kind: CrmBrowseKind, id: string) {
  switch (kind) {
    case "account":
      return getAccount(id)
    case "contact":
      return getContact(id)
    case "lead":
      return getLead(id)
    case "opportunity":
      return getOpportunity(id)
    case "activity":
      return getActivity(id)
    case "case":
      return getCase(id)
    case "campaign":
      return getCampaign(id)
    case "rate_request":
      return getRateRequest(id)
  }
}

export async function createRecord(kind: CrmBrowseKind, input: CrmWrite) {
  switch (kind) {
    case "account":
      return createAccount(input)
    case "contact":
      return createContact(input)
    case "lead":
      return createLead(input)
    case "opportunity":
      return createOpportunity(input)
    case "activity":
      return createActivity(input)
    case "case":
      return createCase(input)
    case "campaign":
      return createCampaign(input)
    case "rate_request":
      return createRateRequest(input)
  }
}

export async function updateRecord(
  kind: CrmBrowseKind,
  id: string,
  input: CrmWrite
) {
  switch (kind) {
    case "account":
      return updateAccount(id, input)
    case "contact":
      return updateContact(id, input)
    case "lead":
      return updateLead(id, input)
    case "opportunity":
      return updateOpportunity(id, input)
    case "activity":
      return updateActivity(id, input)
    case "case":
      return updateCase(id, input)
    case "campaign":
      return updateCampaign(id, input)
    case "rate_request":
      return updateRateRequest(id, input)
  }
}

export async function deactivateRecord(kind: CrmBrowseKind, id: string) {
  switch (kind) {
    case "account":
      return deactivateAccount(id)
    case "contact":
      return deactivateContact(id)
    case "lead":
      return deactivateLead(id)
    case "opportunity":
      return deactivateOpportunity(id)
    case "activity":
      return deactivateActivity(id)
    case "case":
      return deactivateCase(id)
    case "campaign":
      return deactivateCampaign(id)
    case "rate_request":
      return deactivateRateRequest(id)
  }
}
