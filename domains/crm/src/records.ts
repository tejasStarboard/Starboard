import type { PackDetails } from "@workspace/quotes-kernel"

import type {
  AccountStatus,
  ActivityKind,
  ActivityParentKind,
  ActivityStatus,
  CampaignStatus,
  CaseStatus,
  ContactStatus,
  LeadStatus,
  OpportunityStage,
  OpportunityStatus,
  RateRequestStatus,
} from "./objects"

type CrmSpine = {
  id: string
  orgId: string
  packId: string
  isActive: boolean
  details: PackDetails
  createdAt: string
  updatedAt: string
}

export type CrmAccountRecord = CrmSpine & {
  name: string
  status: AccountStatus
}

export type CrmContactRecord = CrmSpine & {
  accountId: string | null
  name: string
  email: string | null
  phone: string | null
  status: ContactStatus
}

export type CrmLeadRecord = CrmSpine & {
  name: string
  companyName: string | null
  email: string | null
  phone: string | null
  status: LeadStatus
  convertedAccountId: string | null
  convertedContactId: string | null
  convertedOpportunityId: string | null
}

export type CrmOpportunityRecord = CrmSpine & {
  accountId: string | null
  contactId: string | null
  name: string
  stage: OpportunityStage
  amount: string | null
  currency: string
  quoteId: string | null
  status: OpportunityStatus
}

export type CrmActivityRecord = CrmSpine & {
  kind: ActivityKind
  subject: string
  body: string | null
  parentKind: ActivityParentKind
  parentId: string
  dueAt: string | null
  completedAt: string | null
  status: ActivityStatus
}

export type CrmCaseRecord = CrmSpine & {
  accountId: string | null
  contactId: string | null
  subject: string
  status: CaseStatus
}

export type CrmCampaignRecord = CrmSpine & {
  name: string
  status: CampaignStatus
}

export type CrmCampaignMemberRecord = {
  id: string
  orgId: string
  campaignId: string
  memberKind: "account" | "contact" | "lead"
  memberId: string
  createdAt: string
}

export type CrmRateRequestRecord = CrmSpine & {
  accountId: string | null
  quoteId: string | null
  name: string
  status: RateRequestStatus
}

export type CrmSearchHit = {
  kind: "account" | "contact" | "lead" | "opportunity" | "case" | "campaign"
  id: string
  title: string
  subtitle: string | null
}
