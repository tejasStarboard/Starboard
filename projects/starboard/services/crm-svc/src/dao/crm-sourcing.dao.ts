import type { Db } from "@workspace/db"
import {
  crmRateRequests,
  type CrmRateRequestInsert,
} from "@workspace/db/schema/crm"
import { and, desc, eq, ilike } from "drizzle-orm"

import type { CrmListQuery } from "./crm-directory.dao"

export class CrmSourcingDao {
  constructor(private readonly db: Db) {}

  async listRateRequests(orgId: string, query: CrmListQuery = {}) {
    const conditions = [eq(crmRateRequests.orgId, orgId)]
    if (!query.includeInactive) {
      conditions.push(eq(crmRateRequests.isActive, true))
    }
    if (query.status) conditions.push(eq(crmRateRequests.status, query.status))
    if (query.accountId) {
      conditions.push(eq(crmRateRequests.accountId, query.accountId))
    }
    if (query.parentId) {
      conditions.push(eq(crmRateRequests.quoteId, query.parentId))
    }
    const needle = query.q?.trim()
    if (needle) conditions.push(ilike(crmRateRequests.name, `%${needle}%`))
    return this.db
      .select()
      .from(crmRateRequests)
      .where(and(...conditions))
      .orderBy(desc(crmRateRequests.updatedAt))
  }

  async getRateRequest(orgId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(crmRateRequests)
      .where(and(eq(crmRateRequests.orgId, orgId), eq(crmRateRequests.id, id)))
      .limit(1)
    return row ?? null
  }

  async createRateRequest(values: CrmRateRequestInsert) {
    const [row] = await this.db
      .insert(crmRateRequests)
      .values(values)
      .returning()
    if (!row) throw new Error("failed to create rate request")
    return row
  }

  async updateRateRequest(
    orgId: string,
    id: string,
    values: Partial<
      Pick<
        CrmRateRequestInsert,
        "accountId" | "quoteId" | "name" | "status" | "isActive" | "details"
      >
    >
  ) {
    const [row] = await this.db
      .update(crmRateRequests)
      .set({ ...values, updatedAt: new Date() })
      .where(and(eq(crmRateRequests.orgId, orgId), eq(crmRateRequests.id, id)))
      .returning()
    return row ?? null
  }
}
