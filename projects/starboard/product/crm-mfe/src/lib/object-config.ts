import {
  ACCOUNT_STATUSES,
  ACTIVITY_KINDS,
  ACTIVITY_STATUSES,
  CAMPAIGN_STATUSES,
  CASE_STATUSES,
  CONTACT_STATUSES,
  LEAD_STATUSES,
  OPPORTUNITY_STAGES,
  RATE_REQUEST_STATUSES,
  type CrmObjectKind,
} from "@workspace/crm"

export type CrmBrowseKind = CrmObjectKind

export type CrmBrowseConfig = {
  kind: CrmBrowseKind
  path: string
  title: string
  plural: string
  createLabel: string
  emptyTitle: string
  emptyDescription: string
  titleField: "name" | "subject"
  statusOptions: readonly string[]
  statusField: "status" | "stage"
}

export const CRM_BROWSE: Record<CrmBrowseKind, CrmBrowseConfig> = {
  account: {
    kind: "account",
    path: "/",
    title: "Account",
    plural: "Accounts",
    createLabel: "New account",
    emptyTitle: "No accounts yet",
    emptyDescription:
      "Add a customer, carrier, origin agent, or destination agent.",
    titleField: "name",
    statusOptions: ACCOUNT_STATUSES,
    statusField: "status",
  },
  contact: {
    kind: "contact",
    path: "/contacts",
    title: "Contact",
    plural: "Contacts",
    createLabel: "New contact",
    emptyTitle: "No contacts yet",
    emptyDescription: "Add people and attach them to an account.",
    titleField: "name",
    statusOptions: CONTACT_STATUSES,
    statusField: "status",
  },
  lead: {
    kind: "lead",
    path: "/leads",
    title: "Lead",
    plural: "Leads",
    createLabel: "New lead",
    emptyTitle: "No leads yet",
    emptyDescription: "Capture inbound names before they become accounts.",
    titleField: "name",
    statusOptions: LEAD_STATUSES,
    statusField: "status",
  },
  opportunity: {
    kind: "opportunity",
    path: "/opportunities",
    title: "Opportunity",
    plural: "Opportunities",
    createLabel: "New opportunity",
    emptyTitle: "No opportunities yet",
    emptyDescription: "Track a sales pursuit before a quote exists.",
    titleField: "name",
    statusOptions: OPPORTUNITY_STAGES,
    statusField: "stage",
  },
  activity: {
    kind: "activity",
    path: "/activities",
    title: "Activity",
    plural: "Activities",
    createLabel: "New activity",
    emptyTitle: "No activities yet",
    emptyDescription: "Log a call, email, meeting, task, or note.",
    titleField: "subject",
    statusOptions: ACTIVITY_STATUSES,
    statusField: "status",
  },
  case: {
    kind: "case",
    path: "/cases",
    title: "Case",
    plural: "Cases",
    createLabel: "New case",
    emptyTitle: "No cases yet",
    emptyDescription: "Open a support ticket on an account or contact.",
    titleField: "subject",
    statusOptions: CASE_STATUSES,
    statusField: "status",
  },
  campaign: {
    kind: "campaign",
    path: "/campaigns",
    title: "Campaign",
    plural: "Campaigns",
    createLabel: "New campaign",
    emptyTitle: "No campaigns yet",
    emptyDescription: "Group outreach across accounts, contacts, and leads.",
    titleField: "name",
    statusOptions: CAMPAIGN_STATUSES,
    statusField: "status",
  },
  rate_request: {
    kind: "rate_request",
    path: "/rate-requests",
    title: "Rate request",
    plural: "Rate requests",
    createLabel: "New rate request",
    emptyTitle: "No rate requests yet",
    emptyDescription:
      "Ask a vendor for a buy rate when contract rates do not cover the lane.",
    titleField: "name",
    statusOptions: RATE_REQUEST_STATUSES,
    statusField: "status",
  },
}

export const ACTIVITY_KIND_OPTIONS = ACTIVITY_KINDS

export function recordTitle(
  record: Record<string, unknown>,
  field: "name" | "subject"
) {
  const value = record[field]
  return typeof value === "string" && value.trim() ? value : "Untitled"
}

export function recordStatus(
  record: Record<string, unknown>,
  field: "status" | "stage"
) {
  const value = record[field]
  return typeof value === "string" ? value : ""
}

export function detailRoute(kind: CrmBrowseKind, id: string) {
  switch (kind) {
    case "account":
      return { to: "/accounts/$accountId" as const, params: { accountId: id } }
    case "contact":
      return { to: "/contacts/$contactId" as const, params: { contactId: id } }
    case "lead":
      return { to: "/leads/$leadId" as const, params: { leadId: id } }
    case "opportunity":
      return {
        to: "/opportunities/$opportunityId" as const,
        params: { opportunityId: id },
      }
    case "activity":
      return {
        to: "/activities/$activityId" as const,
        params: { activityId: id },
      }
    case "case":
      return { to: "/cases/$caseId" as const, params: { caseId: id } }
    case "campaign":
      return {
        to: "/campaigns/$campaignId" as const,
        params: { campaignId: id },
      }
    case "rate_request":
      return {
        to: "/rate-requests/$rateRequestId" as const,
        params: { rateRequestId: id },
      }
  }
}

export function browseRoute(kind: CrmBrowseKind) {
  return CRM_BROWSE[kind].path === "/"
    ? ({ to: "/" as const } as const)
    : ({ to: CRM_BROWSE[kind].path } as const)
}
