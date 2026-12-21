import {
  FREIGHT_CRM_PACK_ID,
  emptyFreightAccountDetails,
  emptyFreightContactDetails,
  freightAccountDetailsSchema,
  readFreightAccountDetails,
  freightContactDetailsSchema,
  type CrmAccountRecord,
  type CrmActivityRecord,
  type CrmContactRecord,
  type CrmSearchHit,
} from "@workspace/crm"
import {
  isAccountStatus,
  isActivityKind,
  isActivityParentKind,
  isActivityStatus,
  isContactStatus,
} from "@workspace/crm-kernel"

import {
  asJson,
  mapAccount,
  mapActivity,
  mapContact,
  parseDate,
  textOrNull,
} from "../crm-map"
import type { CrmDirectoryDao } from "../dao/crm-directory.dao"
import type { CrmPipelineDao } from "../dao/crm-pipeline.dao"
import type { CrmSupportDao } from "../dao/crm-support.dao"
import {
  CrmServiceError,
  type CrmListQuery,
  type CrmWriteInput,
} from "./crm-error"
import type { PackCatalogService } from "./pack-catalog.service"

export class CrmDirectoryService {
  constructor(
    private readonly directory: CrmDirectoryDao,
    private readonly pipeline: CrmPipelineDao,
    private readonly support: CrmSupportDao,
    private readonly packs: PackCatalogService
  ) {}

  async listAccounts(orgId: string, query: CrmListQuery = {}) {
    await this.packs.ensureFreightInstalled(orgId)
    const rows = await this.directory.listAccounts(orgId, query)
    return rows.map(mapAccount)
  }

  async getAccount(orgId: string, id: string): Promise<CrmAccountRecord> {
    const row = await this.directory.getAccount(orgId, id)
    if (!row) throw new CrmServiceError("not_found", "Account not found")
    return mapAccount(row)
  }

  async createAccount(
    orgId: string,
    input: CrmWriteInput
  ): Promise<CrmAccountRecord> {
    await this.packs.ensureFreightInstalled(orgId)
    const details = this.parseAccountDetails(
      input.details ?? emptyFreightAccountDetails()
    )
    const row = await this.directory.createAccount({
      orgId,
      packId: FREIGHT_CRM_PACK_ID,
      name: input.name?.trim() || "Untitled account",
      status: this.parseAccountStatus(input.status) ?? "active",
      isActive: input.isActive ?? true,
      details: asJson(details),
    })
    return mapAccount(row)
  }

  async updateAccount(
    orgId: string,
    id: string,
    input: CrmWriteInput
  ): Promise<CrmAccountRecord> {
    const current = await this.getAccount(orgId, id)
    const details =
      input.details === undefined
        ? undefined
        : this.parseAccountDetails({
            ...readFreightAccountDetails(current.details),
            ...(typeof input.details === "object" && input.details
              ? input.details
              : {}),
          })
    const row = await this.directory.updateAccount(orgId, id, {
      name: input.name?.trim() || undefined,
      status: this.parseAccountStatus(input.status),
      isActive:
        typeof input.isActive === "boolean" ? input.isActive : undefined,
      details: details ? asJson(details) : undefined,
    })
    if (!row) throw new CrmServiceError("not_found", "Account not found")
    return mapAccount(row)
  }

  async deactivateAccount(orgId: string, id: string): Promise<void> {
    await this.updateAccount(orgId, id, { isActive: false })
  }

  async listContacts(orgId: string, query: CrmListQuery = {}) {
    await this.packs.ensureFreightInstalled(orgId)
    const rows = await this.directory.listContacts(orgId, query)
    return rows.map(mapContact)
  }

  async getContact(orgId: string, id: string): Promise<CrmContactRecord> {
    const row = await this.directory.getContact(orgId, id)
    if (!row) throw new CrmServiceError("not_found", "Contact not found")
    return mapContact(row)
  }

  async createContact(
    orgId: string,
    input: CrmWriteInput
  ): Promise<CrmContactRecord> {
    await this.packs.ensureFreightInstalled(orgId)
    if (input.accountId) await this.getAccount(orgId, input.accountId)
    const details = this.parseContactDetails(
      input.details ?? emptyFreightContactDetails()
    )
    const row = await this.directory.createContact({
      orgId,
      packId: FREIGHT_CRM_PACK_ID,
      accountId: input.accountId ?? null,
      name: input.name?.trim() || "Untitled contact",
      email: textOrNull(input.email),
      phone: textOrNull(input.phone),
      status: this.parseContactStatus(input.status) ?? "active",
      isActive: input.isActive ?? true,
      details: asJson(details),
    })
    return mapContact(row)
  }

  async updateContact(
    orgId: string,
    id: string,
    input: CrmWriteInput
  ): Promise<CrmContactRecord> {
    await this.getContact(orgId, id)
    if (input.accountId) await this.getAccount(orgId, input.accountId)
    const details =
      input.details === undefined
        ? undefined
        : this.parseContactDetails(input.details)
    const row = await this.directory.updateContact(orgId, id, {
      accountId: input.accountId === undefined ? undefined : input.accountId,
      name: input.name?.trim() || undefined,
      email: input.email === undefined ? undefined : textOrNull(input.email),
      phone: input.phone === undefined ? undefined : textOrNull(input.phone),
      status: this.parseContactStatus(input.status),
      isActive:
        typeof input.isActive === "boolean" ? input.isActive : undefined,
      details: details ? asJson(details) : undefined,
    })
    if (!row) throw new CrmServiceError("not_found", "Contact not found")
    return mapContact(row)
  }

  async deactivateContact(orgId: string, id: string): Promise<void> {
    await this.updateContact(orgId, id, { isActive: false })
  }

  async listActivities(orgId: string, query: CrmListQuery = {}) {
    await this.packs.ensureFreightInstalled(orgId)
    const rows = await this.directory.listActivities(orgId, query)
    return rows.map(mapActivity)
  }

  async getActivity(orgId: string, id: string): Promise<CrmActivityRecord> {
    const row = await this.directory.getActivity(orgId, id)
    if (!row) throw new CrmServiceError("not_found", "Activity not found")
    return mapActivity(row)
  }

  async createActivity(
    orgId: string,
    input: CrmWriteInput
  ): Promise<CrmActivityRecord> {
    await this.packs.ensureFreightInstalled(orgId)
    const parentKind = this.parseParentKind(input.parentKind)
    const parentId = input.parentId?.trim()
    if (!parentId)
      throw new CrmServiceError("invalid", "Activity parent is required")
    const row = await this.directory.createActivity({
      orgId,
      packId: FREIGHT_CRM_PACK_ID,
      kind: this.parseActivityKind(input.kind) ?? "note",
      subject:
        input.subject?.trim() || input.name?.trim() || "Untitled activity",
      body: textOrNull(input.body),
      parentKind,
      parentId,
      dueAt: parseDate(input.dueAt),
      completedAt: parseDate(input.completedAt),
      status: this.parseActivityStatus(input.status) ?? "open",
      isActive: input.isActive ?? true,
      details: asJson(input.details ?? {}),
    })
    return mapActivity(row)
  }

  async updateActivity(
    orgId: string,
    id: string,
    input: CrmWriteInput
  ): Promise<CrmActivityRecord> {
    await this.getActivity(orgId, id)
    const row = await this.directory.updateActivity(orgId, id, {
      kind: this.parseActivityKind(input.kind),
      subject: input.subject?.trim() || input.name?.trim() || undefined,
      body: input.body === undefined ? undefined : textOrNull(input.body),
      parentKind: input.parentKind
        ? this.parseParentKind(input.parentKind)
        : undefined,
      parentId: input.parentId?.trim() || undefined,
      dueAt: input.dueAt === undefined ? undefined : parseDate(input.dueAt),
      completedAt:
        input.completedAt === undefined
          ? undefined
          : parseDate(input.completedAt),
      status: this.parseActivityStatus(input.status),
      isActive:
        typeof input.isActive === "boolean" ? input.isActive : undefined,
      details: input.details === undefined ? undefined : asJson(input.details),
    })
    if (!row) throw new CrmServiceError("not_found", "Activity not found")
    return mapActivity(row)
  }

  async deactivateActivity(orgId: string, id: string): Promise<void> {
    await this.updateActivity(orgId, id, { isActive: false })
  }

  async search(orgId: string, q: string, limit = 20): Promise<CrmSearchHit[]> {
    await this.packs.ensureFreightInstalled(orgId)
    const query = { q, includeInactive: false }
    const [accounts, contacts, leads, opportunities, cases, campaigns] =
      await Promise.all([
        this.directory.listAccounts(orgId, query),
        this.directory.listContacts(orgId, query),
        this.pipeline.listLeads(orgId, query),
        this.pipeline.listOpportunities(orgId, query),
        this.support.listCases(orgId, query),
        this.support.listCampaigns(orgId, query),
      ])
    const hits: CrmSearchHit[] = [
      ...accounts.map((row) => ({
        kind: "account" as const,
        id: row.id,
        title: row.name,
        subtitle: "Account",
      })),
      ...contacts.map((row) => ({
        kind: "contact" as const,
        id: row.id,
        title: row.name,
        subtitle: row.email,
      })),
      ...leads.map((row) => ({
        kind: "lead" as const,
        id: row.id,
        title: row.name,
        subtitle: row.companyName,
      })),
      ...opportunities.map((row) => ({
        kind: "opportunity" as const,
        id: row.id,
        title: row.name,
        subtitle: row.stage,
      })),
      ...cases.map((row) => ({
        kind: "case" as const,
        id: row.id,
        title: row.subject,
        subtitle: "Case",
      })),
      ...campaigns.map((row) => ({
        kind: "campaign" as const,
        id: row.id,
        title: row.name,
        subtitle: "Campaign",
      })),
    ]
    return hits.slice(0, limit)
  }

  private parseAccountDetails(value: unknown) {
    const parsed = freightAccountDetailsSchema.safeParse(value)
    if (!parsed.success) {
      throw new CrmServiceError("invalid", "Invalid account details")
    }
    return parsed.data
  }

  private parseContactDetails(value: unknown) {
    const parsed = freightContactDetailsSchema.safeParse(value)
    if (!parsed.success) {
      throw new CrmServiceError("invalid", "Invalid contact details")
    }
    return parsed.data
  }

  private parseAccountStatus(value: string | undefined) {
    if (value == null || value === "") return undefined
    if (!isAccountStatus(value)) {
      throw new CrmServiceError("invalid", "Unknown account status")
    }
    return value
  }

  private parseContactStatus(value: string | undefined) {
    if (value == null || value === "") return undefined
    if (!isContactStatus(value)) {
      throw new CrmServiceError("invalid", "Unknown contact status")
    }
    return value
  }

  private parseActivityKind(value: string | undefined) {
    if (value == null || value === "") return undefined
    if (!isActivityKind(value)) {
      throw new CrmServiceError("invalid", "Unknown activity kind")
    }
    return value
  }

  private parseActivityStatus(value: string | undefined) {
    if (value == null || value === "") return undefined
    if (!isActivityStatus(value)) {
      throw new CrmServiceError("invalid", "Unknown activity status")
    }
    return value
  }

  private parseParentKind(value: string | undefined) {
    if (!value || !isActivityParentKind(value)) {
      throw new CrmServiceError("invalid", "Unknown activity parent")
    }
    return value
  }
}
