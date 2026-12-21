import type { Db } from "@workspace/db"
import {
  crmCampaignMembers,
  crmCampaigns,
  crmCases,
  type CrmCampaignInsert,
  type CrmCampaignMemberInsert,
  type CrmCaseInsert,
} from "@workspace/db/schema/crm"
import { and, desc, eq, ilike } from "drizzle-orm"

import type { CrmListQuery } from "./crm-directory.dao"

export class CrmSupportDao {
  constructor(private readonly db: Db) {}

  async listCases(orgId: string, query: CrmListQuery = {}) {
    const conditions = [eq(crmCases.orgId, orgId)]
    if (!query.includeInactive) conditions.push(eq(crmCases.isActive, true))
    if (query.status) conditions.push(eq(crmCases.status, query.status))
    if (query.accountId)
      conditions.push(eq(crmCases.accountId, query.accountId))
    const needle = query.q?.trim()
    if (needle) conditions.push(ilike(crmCases.subject, `%${needle}%`))
    return this.db
      .select()
      .from(crmCases)
      .where(and(...conditions))
      .orderBy(desc(crmCases.updatedAt))
  }

  async getCase(orgId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(crmCases)
      .where(and(eq(crmCases.orgId, orgId), eq(crmCases.id, id)))
      .limit(1)
    return row ?? null
  }

  async createCase(values: CrmCaseInsert) {
    const [row] = await this.db.insert(crmCases).values(values).returning()
    if (!row) throw new Error("failed to create case")
    return row
  }

  async updateCase(
    orgId: string,
    id: string,
    values: Partial<
      Pick<
        CrmCaseInsert,
        | "accountId"
        | "contactId"
        | "subject"
        | "status"
        | "isActive"
        | "details"
      >
    >
  ) {
    const [row] = await this.db
      .update(crmCases)
      .set({ ...values, updatedAt: new Date() })
      .where(and(eq(crmCases.orgId, orgId), eq(crmCases.id, id)))
      .returning()
    return row ?? null
  }

  async listCampaigns(orgId: string, query: CrmListQuery = {}) {
    const conditions = [eq(crmCampaigns.orgId, orgId)]
    if (!query.includeInactive) conditions.push(eq(crmCampaigns.isActive, true))
    if (query.status) conditions.push(eq(crmCampaigns.status, query.status))
    const needle = query.q?.trim()
    if (needle) conditions.push(ilike(crmCampaigns.name, `%${needle}%`))
    return this.db
      .select()
      .from(crmCampaigns)
      .where(and(...conditions))
      .orderBy(desc(crmCampaigns.updatedAt))
  }

  async getCampaign(orgId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(crmCampaigns)
      .where(and(eq(crmCampaigns.orgId, orgId), eq(crmCampaigns.id, id)))
      .limit(1)
    return row ?? null
  }

  async createCampaign(values: CrmCampaignInsert) {
    const [row] = await this.db.insert(crmCampaigns).values(values).returning()
    if (!row) throw new Error("failed to create campaign")
    return row
  }

  async updateCampaign(
    orgId: string,
    id: string,
    values: Partial<
      Pick<CrmCampaignInsert, "name" | "status" | "isActive" | "details">
    >
  ) {
    const [row] = await this.db
      .update(crmCampaigns)
      .set({ ...values, updatedAt: new Date() })
      .where(and(eq(crmCampaigns.orgId, orgId), eq(crmCampaigns.id, id)))
      .returning()
    return row ?? null
  }

  async listMembers(orgId: string, campaignId: string) {
    return this.db
      .select()
      .from(crmCampaignMembers)
      .where(
        and(
          eq(crmCampaignMembers.orgId, orgId),
          eq(crmCampaignMembers.campaignId, campaignId)
        )
      )
  }

  async addMember(values: CrmCampaignMemberInsert) {
    const [row] = await this.db
      .insert(crmCampaignMembers)
      .values(values)
      .onConflictDoNothing({
        target: [
          crmCampaignMembers.campaignId,
          crmCampaignMembers.memberKind,
          crmCampaignMembers.memberId,
        ],
      })
      .returning()
    return row ?? null
  }

  async removeMember(orgId: string, campaignId: string, memberId: string) {
    const [row] = await this.db
      .delete(crmCampaignMembers)
      .where(
        and(
          eq(crmCampaignMembers.orgId, orgId),
          eq(crmCampaignMembers.campaignId, campaignId),
          eq(crmCampaignMembers.id, memberId)
        )
      )
      .returning({ id: crmCampaignMembers.id })
    return Boolean(row)
  }
}
