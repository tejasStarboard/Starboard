import type { AuditPort } from "@workspace/audit"
import type { AuthPort, Session } from "@workspace/auth"
import {
  AuthWithSuperadminPort,
  superadminPayloadToSession,
  type SuperadminCookiePayload,
} from "@workspace/auth"
import {
  entitlements,
  members,
  organizations,
  roles,
  user,
  type Db,
} from "@workspace/db"
import { and, desc, eq, sql } from "drizzle-orm"

import { createOrganizationWithDefaults } from "../lib/org-seed"
import { superadminActor } from "../lib/superadmin-actor"

export type AdminOrgSummary = {
  id: string
  name: string
  slug: string
  createdAt?: Date
  memberCount?: number
  plan?: string
}

export type AdminOrgListItem = AdminOrgSummary & {
  memberCount: number
  plan: string
}

export type AdminOrgDetail = AdminOrgSummary & {
  legalName: string | null
  website: string | null
  createdAt: Date
  updatedAt: Date
}

export type AdminMemberSummary = {
  memberId: string
  userId: string
  roleId: string
  roleKey: string
  roleName: string
}

export type AdminSuperadminUser = {
  id: string
  email: string
  name: string | null
  isSuperAdmin: boolean
}

export class AdminService {
  constructor(
    private readonly db: Db,
    private readonly auth: AuthPort,
    private readonly adminAuth: AuthWithSuperadminPort,
    private readonly audit: AuditPort
  ) {}

  /** Accept BA session with isSuperAdmin or break-glass admin cookie. */
  async requireSuperAdmin(headers: Headers): Promise<Session> {
    const session = await this.auth.getSession(headers)
    if (!session?.isSuperAdmin) throw new Error("unauthorized")
    return session
  }

  /** @deprecated Prefer requireSuperAdmin; kept for callers that only need the cookie. */
  requireAdminCookie(headers: Headers): SuperadminCookiePayload {
    const payload = this.adminAuth.readAdminPayload(headers)
    if (!payload) throw new Error("unauthorized")
    return payload
  }

  private actorEmail(session: Session): string {
    return session.user.email
  }

  private resolveAdminPayload(
    headers: Headers,
    session: Session
  ): SuperadminCookiePayload {
    const existing = this.adminAuth.readAdminPayload(headers)
    if (existing) {
      return {
        ...existing,
        actorEmail: existing.actorEmail?.trim() || this.actorEmail(session),
      }
    }
    return this.adminAuth.mintAdminCookie({
      actorEmail: this.actorEmail(session),
    }).payload
  }

  async listOrgs(): Promise<AdminOrgListItem[]> {
    const rows = await this.db
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        createdAt: organizations.createdAt,
        memberCount: sql<number>`(
          select count(*)::int
          from ${members}
          where ${members.organizationId} = ${organizations.id}
        )`,
        plan: sql<string | null>`(
          select ${entitlements.plan}
          from ${entitlements}
          where ${entitlements.orgId} = ${organizations.id}::text
          order by ${entitlements.updatedAt} desc
          limit 1
        )`,
      })
      .from(organizations)
      .orderBy(desc(organizations.createdAt))

    return rows.map((row) => ({
      ...row,
      memberCount: Number(row.memberCount ?? 0),
      plan: row.plan?.trim() || "free",
    }))
  }

  async createOrg(headers: Headers, name: string): Promise<AdminOrgDetail> {
    const session = await this.requireSuperAdmin(headers)
    const seeded = await createOrganizationWithDefaults(this.db, { name })
    const org = await this.getOrg(seeded.organizationId)
    if (!org) throw new Error("organization missing after create")

    await this.audit.record({
      actor: superadminActor(this.actorEmail(session)),
      action: "admin.org.create",
      resource: "admin",
      metadata: { organizationId: org.id, name: org.name },
    })

    return org
  }

  async getOrg(organizationId: string): Promise<AdminOrgDetail | null> {
    const [row] = await this.db
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        legalName: organizations.legalName,
        website: organizations.website,
        createdAt: organizations.createdAt,
        updatedAt: organizations.updatedAt,
      })
      .from(organizations)
      .where(eq(organizations.id, organizationId))
      .limit(1)
    return row ?? null
  }

  async listMembers(organizationId: string): Promise<AdminMemberSummary[]> {
    return this.db
      .select({
        memberId: members.id,
        userId: members.userId,
        roleId: members.roleId,
        roleKey: roles.key,
        roleName: roles.name,
      })
      .from(members)
      .innerJoin(roles, eq(roles.id, members.roleId))
      .where(eq(members.organizationId, organizationId))
  }

  async listSuperadmins(): Promise<AdminSuperadminUser[]> {
    const rows = await this.db
      .select({
        id: user.id,
        email: user.email,
        name: user.name,
        isSuperAdmin: user.isSuperAdmin,
      })
      .from(user)
      .where(eq(user.isSuperAdmin, true))
      .orderBy(user.email)

    return rows.map((row) => ({
      id: row.id,
      email: row.email,
      name: row.name ?? null,
      isSuperAdmin: row.isSuperAdmin,
    }))
  }

  async grantSuperadmin(
    headers: Headers,
    email: string
  ): Promise<AdminSuperadminUser> {
    const session = await this.requireSuperAdmin(headers)
    const normalized = email.trim().toLowerCase()
    if (!normalized) throw new Error("invalid_argument")

    const [target] = await this.db
      .select({
        id: user.id,
        email: user.email,
        name: user.name,
        isSuperAdmin: user.isSuperAdmin,
      })
      .from(user)
      .where(sql`lower(${user.email}) = ${normalized}`)
      .limit(1)

    if (!target) throw new Error("not_found")

    if (!target.isSuperAdmin) {
      await this.db
        .update(user)
        .set({ isSuperAdmin: true, updatedAt: new Date() })
        .where(eq(user.id, target.id))
    }

    await this.audit.record({
      actor: superadminActor(this.actorEmail(session)),
      action: "admin.superadmin.grant",
      resource: "admin",
      metadata: {
        targetUserId: target.id,
        targetEmail: target.email,
      },
    })

    return {
      id: target.id,
      email: target.email,
      name: target.name ?? null,
      isSuperAdmin: true,
    }
  }

  async revokeSuperadmin(
    headers: Headers,
    input: { userId?: string; email?: string }
  ): Promise<AdminSuperadminUser> {
    const session = await this.requireSuperAdmin(headers)
    const email = input.email?.trim().toLowerCase()
    const userId = input.userId?.trim()

    if (!email && !userId) throw new Error("invalid_argument")

    const [target] = await this.db
      .select({
        id: user.id,
        email: user.email,
        name: user.name,
        isSuperAdmin: user.isSuperAdmin,
      })
      .from(user)
      .where(
        userId ? eq(user.id, userId) : sql`lower(${user.email}) = ${email!}`
      )
      .limit(1)

    if (!target) throw new Error("not_found")

    if (target.id === session.user.id || target.email === session.user.email) {
      throw new Error("failed_precondition")
    }

    if (target.isSuperAdmin) {
      await this.db
        .update(user)
        .set({ isSuperAdmin: false, updatedAt: new Date() })
        .where(eq(user.id, target.id))
    }

    await this.audit.record({
      actor: superadminActor(this.actorEmail(session)),
      action: "admin.superadmin.revoke",
      resource: "admin",
      metadata: {
        targetUserId: target.id,
        targetEmail: target.email,
      },
    })

    return {
      id: target.id,
      email: target.email,
      name: target.name ?? null,
      isSuperAdmin: false,
    }
  }

  async switchOrg(
    headers: Headers,
    organizationId: string
  ): Promise<{ session: Session; sealed: string }> {
    const session = await this.requireSuperAdmin(headers)
    const [org] = await this.db
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.id, organizationId))
      .limit(1)
    if (!org) throw new Error("not_found")

    const payload = this.resolveAdminPayload(headers, session)
    const next: SuperadminCookiePayload = {
      ...payload,
      activeOrganizationId: organizationId,
      impersonateUserId: null,
      impersonateMemberId: null,
      actorEmail: this.actorEmail(session),
    }
    const sealed = this.adminAuth.sealPayload(next)
    await this.audit.record({
      actor: superadminActor(this.actorEmail(session)),
      action: "admin.org.switch",
      resource: "admin",
      metadata: { organizationId },
    })
    return {
      session: superadminPayloadToSession(next, this.actorEmail(session)),
      sealed,
    }
  }

  async startImpersonate(
    headers: Headers,
    input: { organizationId: string; memberId: string },
    resolveUser: (
      userId: string
    ) => Promise<{ id: string; email: string; name?: string | null } | null>
  ): Promise<{ session: Session; sealed: string }> {
    const session = await this.requireSuperAdmin(headers)
    const [row] = await this.db
      .select({
        memberId: members.id,
        userId: members.userId,
        organizationId: members.organizationId,
      })
      .from(members)
      .where(
        and(
          eq(members.id, input.memberId),
          eq(members.organizationId, input.organizationId)
        )
      )
      .limit(1)

    if (!row) throw new Error("not_found")

    const target = await resolveUser(row.userId)
    if (!target) throw new Error("not_found")

    const payload = this.resolveAdminPayload(headers, session)
    const next: SuperadminCookiePayload = {
      ...payload,
      activeOrganizationId: row.organizationId,
      impersonateUserId: row.userId,
      impersonateMemberId: row.memberId,
      actorEmail: this.actorEmail(session),
    }
    const sealed = this.adminAuth.sealPayload(next)
    await this.audit.record({
      actor: superadminActor(this.actorEmail(session)),
      action: "admin.impersonate.start",
      resource: "admin",
      metadata: {
        organizationId: row.organizationId,
        memberId: row.memberId,
        targetUserId: row.userId,
        targetEmail: target.email,
      },
    })
    return {
      session: superadminPayloadToSession(
        next,
        this.actorEmail(session),
        target
      ),
      sealed,
    }
  }

  async stopImpersonate(
    headers: Headers
  ): Promise<{ session: Session; sealed: string }> {
    const session = await this.requireSuperAdmin(headers)
    const payload = this.resolveAdminPayload(headers, session)
    const previousUserId = payload.impersonateUserId
    const previousMemberId = payload.impersonateMemberId
    let previousEmail: string | null = null
    if (previousUserId) {
      const [prev] = await this.db
        .select({ email: user.email })
        .from(user)
        .where(eq(user.id, previousUserId))
        .limit(1)
      previousEmail = prev?.email ?? null
    }
    const next: SuperadminCookiePayload = {
      ...payload,
      impersonateUserId: null,
      impersonateMemberId: null,
      actorEmail: this.actorEmail(session),
    }
    const sealed = this.adminAuth.sealPayload(next)
    await this.audit.record({
      actor: superadminActor(this.actorEmail(session)),
      action: "admin.impersonate.stop",
      resource: "admin",
      metadata: {
        previousUserId: previousUserId ?? null,
        previousMemberId: previousMemberId ?? null,
        previousEmail,
      },
    })
    return {
      session: superadminPayloadToSession(next, this.actorEmail(session)),
      sealed,
    }
  }
}
