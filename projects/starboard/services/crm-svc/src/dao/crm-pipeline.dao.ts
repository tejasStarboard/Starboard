import type { Db } from "@workspace/db"
import {
  crmLeads,
  crmOpportunities,
  type CrmLeadInsert,
  type CrmOpportunityInsert,
} from "@workspace/db/schema/crm"
import { and, desc, eq, ilike, or } from "drizzle-orm"

import type { CrmListQuery } from "./crm-directory.dao"

export class CrmPipelineDao {
  constructor(private readonly db: Db) {}

  async listLeads(orgId: string, query: CrmListQuery = {}) {
    const conditions = [eq(crmLeads.orgId, orgId)]
    if (!query.includeInactive) conditions.push(eq(crmLeads.isActive, true))
    if (query.status) conditions.push(eq(crmLeads.status, query.status))
    const needle = query.q?.trim()
    if (needle) {
      const like = `%${needle}%`
      conditions.push(
        or(
          ilike(crmLeads.name, like),
          ilike(crmLeads.companyName, like),
          ilike(crmLeads.email, like)
        )!
      )
    }
    return this.db
      .select()
      .from(crmLeads)
      .where(and(...conditions))
      .orderBy(desc(crmLeads.updatedAt))
  }

  async getLead(orgId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(crmLeads)
      .where(and(eq(crmLeads.orgId, orgId), eq(crmLeads.id, id)))
      .limit(1)
    return row ?? null
  }

  async createLead(values: CrmLeadInsert) {
    const [row] = await this.db.insert(crmLeads).values(values).returning()
    if (!row) throw new Error("failed to create lead")
    return row
  }

  async updateLead(
    orgId: string,
    id: string,
    values: Partial<
      Pick<
        CrmLeadInsert,
        | "name"
        | "companyName"
        | "email"
        | "phone"
        | "status"
        | "isActive"
        | "convertedAccountId"
        | "convertedContactId"
        | "convertedOpportunityId"
        | "details"
      >
    >
  ) {
    const [row] = await this.db
      .update(crmLeads)
      .set({ ...values, updatedAt: new Date() })
      .where(and(eq(crmLeads.orgId, orgId), eq(crmLeads.id, id)))
      .returning()
    return row ?? null
  }

  async listOpportunities(orgId: string, query: CrmListQuery = {}) {
    const conditions = [eq(crmOpportunities.orgId, orgId)]
    if (!query.includeInactive) {
      conditions.push(eq(crmOpportunities.isActive, true))
    }
    if (query.status) conditions.push(eq(crmOpportunities.stage, query.status))
    if (query.accountId) {
      conditions.push(eq(crmOpportunities.accountId, query.accountId))
    }
    const needle = query.q?.trim()
    if (needle) conditions.push(ilike(crmOpportunities.name, `%${needle}%`))
    return this.db
      .select()
      .from(crmOpportunities)
      .where(and(...conditions))
      .orderBy(desc(crmOpportunities.updatedAt))
  }

  async getOpportunity(orgId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(crmOpportunities)
      .where(
        and(eq(crmOpportunities.orgId, orgId), eq(crmOpportunities.id, id))
      )
      .limit(1)
    return row ?? null
  }

  async createOpportunity(values: CrmOpportunityInsert) {
    const [row] = await this.db
      .insert(crmOpportunities)
      .values(values)
      .returning()
    if (!row) throw new Error("failed to create opportunity")
    return row
  }

  async updateOpportunity(
    orgId: string,
    id: string,
    values: Partial<
      Pick<
        CrmOpportunityInsert,
        | "accountId"
        | "contactId"
        | "name"
        | "stage"
        | "amount"
        | "currency"
        | "quoteId"
        | "status"
        | "isActive"
        | "details"
      >
    >
  ) {
    const [row] = await this.db
      .update(crmOpportunities)
      .set({ ...values, updatedAt: new Date() })
      .where(
        and(eq(crmOpportunities.orgId, orgId), eq(crmOpportunities.id, id))
      )
      .returning()
    return row ?? null
  }
}
