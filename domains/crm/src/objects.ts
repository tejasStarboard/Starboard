export const CRM_OBJECT_KINDS = [
  "account",
  "contact",
  "lead",
  "opportunity",
  "activity",
  "case",
  "campaign",
  "rate_request",
] as const

export type CrmObjectKind = (typeof CRM_OBJECT_KINDS)[number]

export function isCrmObjectKind(value: string): value is CrmObjectKind {
  return (CRM_OBJECT_KINDS as readonly string[]).includes(value)
}

export const ACCOUNT_STATUSES = ["prospect", "active", "inactive"] as const
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number]

export const CONTACT_STATUSES = ["active", "inactive"] as const
export type ContactStatus = (typeof CONTACT_STATUSES)[number]

export const LEAD_STATUSES = [
  "new",
  "working",
  "qualified",
  "converted",
  "disqualified",
] as const
export type LeadStatus = (typeof LEAD_STATUSES)[number]

export const OPPORTUNITY_STAGES = [
  "prospecting",
  "qualifying",
  "quoting",
  "negotiation",
  "won",
  "lost",
] as const
export type OpportunityStage = (typeof OPPORTUNITY_STAGES)[number]

export const OPPORTUNITY_STATUSES = ["open", "won", "lost"] as const
export type OpportunityStatus = (typeof OPPORTUNITY_STATUSES)[number]

export const ACTIVITY_KINDS = [
  "call",
  "email",
  "meeting",
  "task",
  "note",
] as const
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]

export const ACTIVITY_PARENT_KINDS = [
  "account",
  "contact",
  "lead",
  "opportunity",
  "case",
  "campaign",
  "rate_request",
] as const
export type ActivityParentKind = (typeof ACTIVITY_PARENT_KINDS)[number]

export const ACTIVITY_STATUSES = ["open", "done"] as const
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number]

export const CASE_STATUSES = ["new", "working", "waiting", "closed"] as const
export type CaseStatus = (typeof CASE_STATUSES)[number]

export const CAMPAIGN_STATUSES = [
  "planned",
  "active",
  "completed",
  "aborted",
] as const
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number]

export const CAMPAIGN_MEMBER_KINDS = ["account", "contact", "lead"] as const
export type CampaignMemberKind = (typeof CAMPAIGN_MEMBER_KINDS)[number]

export const RATE_REQUEST_STATUSES = [
  "draft",
  "requested",
  "received",
  "applied",
  "cancelled",
] as const
export type RateRequestStatus = (typeof RATE_REQUEST_STATUSES)[number]

export function isInList<T extends string>(
  list: readonly T[],
  value: string
): value is T {
  return (list as readonly string[]).includes(value)
}

export function isAccountStatus(value: string): value is AccountStatus {
  return isInList(ACCOUNT_STATUSES, value)
}

export function isContactStatus(value: string): value is ContactStatus {
  return isInList(CONTACT_STATUSES, value)
}

export function isLeadStatus(value: string): value is LeadStatus {
  return isInList(LEAD_STATUSES, value)
}

export function isOpportunityStage(value: string): value is OpportunityStage {
  return isInList(OPPORTUNITY_STAGES, value)
}

export function isOpportunityStatus(value: string): value is OpportunityStatus {
  return isInList(OPPORTUNITY_STATUSES, value)
}

export function isActivityKind(value: string): value is ActivityKind {
  return isInList(ACTIVITY_KINDS, value)
}

export function isActivityParentKind(
  value: string
): value is ActivityParentKind {
  return isInList(ACTIVITY_PARENT_KINDS, value)
}

export function isActivityStatus(value: string): value is ActivityStatus {
  return isInList(ACTIVITY_STATUSES, value)
}

export function isCaseStatus(value: string): value is CaseStatus {
  return isInList(CASE_STATUSES, value)
}

export function isCampaignStatus(value: string): value is CampaignStatus {
  return isInList(CAMPAIGN_STATUSES, value)
}

export function isCampaignMemberKind(
  value: string
): value is CampaignMemberKind {
  return isInList(CAMPAIGN_MEMBER_KINDS, value)
}

export function isRateRequestStatus(value: string): value is RateRequestStatus {
  return isInList(RATE_REQUEST_STATUSES, value)
}

export const CRM_OBJECT_LABELS: Record<CrmObjectKind, string> = {
  account: "Account",
  contact: "Contact",
  lead: "Lead",
  opportunity: "Opportunity",
  activity: "Activity",
  case: "Case",
  campaign: "Campaign",
  rate_request: "Rate request",
}

export const CRM_OBJECT_PLURALS: Record<CrmObjectKind, string> = {
  account: "Accounts",
  contact: "Contacts",
  lead: "Leads",
  opportunity: "Opportunities",
  activity: "Activities",
  case: "Cases",
  campaign: "Campaigns",
  rate_request: "Rate requests",
}
