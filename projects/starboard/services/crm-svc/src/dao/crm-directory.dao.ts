import type { Db } from "@workspace/db"
import {
  crmAccounts,
  crmActivities,
  crmContacts,
  type CrmAccountInsert,
  type CrmActivityInsert,
  type CrmContactInsert,
} from "@workspace/db/schema/crm"
import { and, desc, eq, ilike, or, sql } from "drizzle-orm"

export type CrmListQuery = {
  q?: string
  status?: string
  role?: string
  accountId?: string
  parentKind?: string
  parentId?: string
  includeInactive?: boolean
}

function activeOnly(includeInactive?: boolean) {
  return includeInactive ? undefined : true
}

export class CrmDirectoryDao {
  constructor(private readonly db: Db) {}

  async listAccounts(orgId: string, query: CrmListQuery = {}) {
    const conditions = [eq(crmAccounts.orgId, orgId)]
    const active = activeOnly(query.includeInactive)
    if (active) conditions.push(eq(crmAccounts.isActive, true))
    if (query.status) conditions.push(eq(crmAccounts.status, query.status))
    if (query.role === "vendor") {
      conditions.push(
        sql`(
          ${crmAccounts.details}->'roles' ? 'vendor'
          OR ${crmAccounts.details}->'roles' ? 'agent'
          OR ${crmAccounts.details}->'roles' ? 'carrier'
          OR ${crmAccounts.details}->'roles' ? 'origin_agent'
          OR ${crmAccounts.details}->'roles' ? 'dest_agent'
        )`
      )
    } else if (query.role) {
      conditions.push(sql`${crmAccounts.details}->'roles' ? ${query.role}`)
    }
    const needle = query.q?.trim()
    if (needle) {
      conditions.push(ilike(crmAccounts.name, `%${needle}%`))
    }
    return this.db
      .select()
      .from(crmAccounts)
      .where(and(...conditions))
      .orderBy(desc(crmAccounts.updatedAt))
  }

  async getAccount(orgId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(crmAccounts)
      .where(and(eq(crmAccounts.orgId, orgId), eq(crmAccounts.id, id)))
      .limit(1)
    return row ?? null
  }

  async createAccount(values: CrmAccountInsert) {
    const [row] = await this.db.insert(crmAccounts).values(values).returning()
    if (!row) throw new Error("failed to create account")
    return row
  }

  async updateAccount(
    orgId: string,
    id: string,
    values: Partial<
      Pick<CrmAccountInsert, "name" | "status" | "isActive" | "details">
    >
  ) {
    const [row] = await this.db
      .update(crmAccounts)
      .set({ ...values, updatedAt: new Date() })
      .where(and(eq(crmAccounts.orgId, orgId), eq(crmAccounts.id, id)))
      .returning()
    return row ?? null
  }

  async listContacts(orgId: string, query: CrmListQuery = {}) {
    const conditions = [eq(crmContacts.orgId, orgId)]
    const active = activeOnly(query.includeInactive)
    if (active) conditions.push(eq(crmContacts.isActive, true))
    if (query.status) conditions.push(eq(crmContacts.status, query.status))
    if (query.accountId)
      conditions.push(eq(crmContacts.accountId, query.accountId))
    const needle = query.q?.trim()
    if (needle) {
      const like = `%${needle}%`
      conditions.push(
        or(
          ilike(crmContacts.name, like),
          ilike(crmContacts.email, like),
          ilike(crmContacts.phone, like)
        )!
      )
    }
    return this.db
      .select()
      .from(crmContacts)
      .where(and(...conditions))
      .orderBy(desc(crmContacts.updatedAt))
  }

  async getContact(orgId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(crmContacts)
      .where(and(eq(crmContacts.orgId, orgId), eq(crmContacts.id, id)))
      .limit(1)
    return row ?? null
  }

  async createContact(values: CrmContactInsert) {
    const [row] = await this.db.insert(crmContacts).values(values).returning()
    if (!row) throw new Error("failed to create contact")
    return row
  }

  async updateContact(
    orgId: string,
    id: string,
    values: Partial<
      Pick<
        CrmContactInsert,
        | "accountId"
        | "name"
        | "email"
        | "phone"
        | "status"
        | "isActive"
        | "details"
      >
    >
  ) {
    const [row] = await this.db
      .update(crmContacts)
      .set({ ...values, updatedAt: new Date() })
      .where(and(eq(crmContacts.orgId, orgId), eq(crmContacts.id, id)))
      .returning()
    return row ?? null
  }

  async listActivities(orgId: string, query: CrmListQuery = {}) {
    const conditions = [eq(crmActivities.orgId, orgId)]
    const active = activeOnly(query.includeInactive)
    if (active) conditions.push(eq(crmActivities.isActive, true))
    if (query.status) conditions.push(eq(crmActivities.status, query.status))
    if (query.parentKind) {
      conditions.push(eq(crmActivities.parentKind, query.parentKind))
    }
    if (query.parentId)
      conditions.push(eq(crmActivities.parentId, query.parentId))
    const needle = query.q?.trim()
    if (needle) {
      conditions.push(ilike(crmActivities.subject, `%${needle}%`))
    }
    return this.db
      .select()
      .from(crmActivities)
      .where(and(...conditions))
      .orderBy(desc(crmActivities.updatedAt))
  }

  async getActivity(orgId: string, id: string) {
    const [row] = await this.db
      .select()
      .from(crmActivities)
      .where(and(eq(crmActivities.orgId, orgId), eq(crmActivities.id, id)))
      .limit(1)
    return row ?? null
  }

  async createActivity(values: CrmActivityInsert) {
    const [row] = await this.db.insert(crmActivities).values(values).returning()
    if (!row) throw new Error("failed to create activity")
    return row
  }

  async updateActivity(
    orgId: string,
    id: string,
    values: Partial<
      Pick<
        CrmActivityInsert,
        | "kind"
        | "subject"
        | "body"
        | "parentKind"
        | "parentId"
        | "dueAt"
        | "completedAt"
        | "status"
        | "isActive"
        | "details"
      >
    >
  ) {
    const [row] = await this.db
      .update(crmActivities)
      .set({ ...values, updatedAt: new Date() })
      .where(and(eq(crmActivities.orgId, orgId), eq(crmActivities.id, id)))
      .returning()
    return row ?? null
  }
}
