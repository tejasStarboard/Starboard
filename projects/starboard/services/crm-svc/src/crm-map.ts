import {
  asPackDetails,
  isAccountStatus,
  isActivityKind,
  isActivityParentKind,
  isActivityStatus,
  isCampaignMemberKind,
  isCampaignStatus,
  isCaseStatus,
  isContactStatus,
  isLeadStatus,
  isOpportunityStage,
  isOpportunityStatus,
  isRateRequestStatus,
  type CrmAccountRecord,
  type CrmActivityRecord,
  type CrmCampaignMemberRecord,
  type CrmCampaignRecord,
  type CrmCaseRecord,
  type CrmContactRecord,
  type CrmLeadRecord,
  type CrmOpportunityRecord,
  type CrmRateRequestRecord,
} from "@workspace/crm-kernel"
import type {
  CrmAccountRow,
  CrmActivityRow,
  CrmCampaignMemberRow,
  CrmCampaignRow,
  CrmCaseRow,
  CrmContactRow,
  CrmLeadRow,
  CrmOpportunityRow,
  CrmRateRequestRow,
} from "@workspace/db/schema/crm"
import type { JsonObject } from "@workspace/module-kit"

export function asJson(value: unknown): JsonObject {
  return JSON.parse(JSON.stringify(value ?? {})) as JsonObject
}

function iso(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null
}

function spine(row: {
  id: string
  orgId: string
  packId: string
  isActive: boolean
  details: unknown
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: row.id,
    orgId: row.orgId,
    packId: row.packId,
    isActive: row.isActive,
    details: asPackDetails(row.details),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }
}

export function mapAccount(row: CrmAccountRow): CrmAccountRecord {
  return {
    ...spine(row),
    name: row.name,
    status: isAccountStatus(row.status) ? row.status : "active",
  }
}

export function mapContact(row: CrmContactRow): CrmContactRecord {
  return {
    ...spine(row),
    accountId: row.accountId,
    name: row.name,
    email: row.email,
    phone: row.phone,
    status: isContactStatus(row.status) ? row.status : "active",
  }
}

export function mapLead(row: CrmLeadRow): CrmLeadRecord {
  return {
    ...spine(row),
    name: row.name,
    companyName: row.companyName,
    email: row.email,
    phone: row.phone,
    status: isLeadStatus(row.status) ? row.status : "new",
    convertedAccountId: row.convertedAccountId,
    convertedContactId: row.convertedContactId,
    convertedOpportunityId: row.convertedOpportunityId,
  }
}

export function mapOpportunity(row: CrmOpportunityRow): CrmOpportunityRecord {
  return {
    ...spine(row),
    accountId: row.accountId,
    contactId: row.contactId,
    name: row.name,
    stage: isOpportunityStage(row.stage) ? row.stage : "prospecting",
    amount: row.amount,
    currency: row.currency,
    quoteId: row.quoteId,
    status: isOpportunityStatus(row.status) ? row.status : "open",
  }
}

export function mapActivity(row: CrmActivityRow): CrmActivityRecord {
  return {
    ...spine(row),
    kind: isActivityKind(row.kind) ? row.kind : "note",
    subject: row.subject,
    body: row.body,
    parentKind: isActivityParentKind(row.parentKind)
      ? row.parentKind
      : "account",
    parentId: row.parentId,
    dueAt: iso(row.dueAt),
    completedAt: iso(row.completedAt),
    status: isActivityStatus(row.status) ? row.status : "open",
  }
}

export function mapCase(row: CrmCaseRow): CrmCaseRecord {
  return {
    ...spine(row),
    accountId: row.accountId,
    contactId: row.contactId,
    subject: row.subject,
    status: isCaseStatus(row.status) ? row.status : "new",
  }
}

export function mapCampaign(row: CrmCampaignRow): CrmCampaignRecord {
  return {
    ...spine(row),
    name: row.name,
    status: isCampaignStatus(row.status) ? row.status : "planned",
  }
}

export function mapCampaignMember(
  row: CrmCampaignMemberRow
): CrmCampaignMemberRecord {
  return {
    id: row.id,
    orgId: row.orgId,
    campaignId: row.campaignId,
    memberKind: isCampaignMemberKind(row.memberKind)
      ? row.memberKind
      : "account",
    memberId: row.memberId,
    createdAt: row.createdAt.toISOString(),
  }
}

export function mapRateRequest(row: CrmRateRequestRow): CrmRateRequestRecord {
  return {
    ...spine(row),
    accountId: row.accountId,
    quoteId: row.quoteId,
    name: row.name,
    status: isRateRequestStatus(row.status) ? row.status : "draft",
  }
}

export function parseDate(value: string | null | undefined): Date | null {
  if (!value?.trim()) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function textOrNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}
