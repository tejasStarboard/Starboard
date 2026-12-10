import type { AuditPort } from "@workspace/audit"
import type { Session } from "@workspace/auth"
import {
  AuthWithOpsPort,
  opsPayloadToSession,
  type OpsCookiePayload,
} from "@workspace/auth"
import { members, organizations, roles, type Db } from "@workspace/db"
import { and, eq } from "drizzle-orm"

import { opsActor } from "../lib/ops-actor"

export type OpsOrgSummary = {
  id: string
  name: string
  slug: string
}

export type OpsMemberSummary = {
  memberId: string
  userId: string
  roleId: string
  roleKey: string
  roleName: string
}

export class OpsService {
  constructor(
    private readonly db: Db,
    private readonly auth: AuthWithOpsPort,
    private readonly audit: AuditPort
  ) {}

  requireOps(headers: Headers): OpsCookiePayload {
    const payload = this.auth.readOpsPayload(headers)
    if (!payload) throw new Error("unauthorized")
    return payload
  }

  async listOrgs(): Promise<OpsOrgSummary[]> {
    return this.db
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
      })
      .from(organizations)
  }

  async listMembers(organizationId: string): Promise<OpsMemberSummary[]> {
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

  async switchOrg(
    headers: Headers,
    organizationId: string
  ): Promise<{ session: Session; sealed: string }> {
    this.requireOps(headers)
    const [org] = await this.db
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.id, organizationId))
      .limit(1)
    if (!org) throw new Error("not_found")

    const payload = this.auth.readOpsPayload(headers)!
    const next: OpsCookiePayload = {
      ...payload,
      activeOrganizationId: organizationId,
      impersonateUserId: null,
      impersonateMemberId: null,
    }
    const sealed = this.auth.sealPayload(next)
    await this.audit.record({
      actor: opsActor(this.auth.opsEmail),
      action: "ops.org.switch",
      resource: "ops",
      metadata: { organizationId },
    })
    return {
      session: opsPayloadToSession(next, this.auth.opsEmail),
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
    this.requireOps(headers)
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

    const user = await resolveUser(row.userId)
    if (!user) throw new Error("not_found")

    const payload = this.auth.readOpsPayload(headers)!
    const next: OpsCookiePayload = {
      ...payload,
      activeOrganizationId: row.organizationId,
      impersonateUserId: row.userId,
      impersonateMemberId: row.memberId,
    }
    const sealed = this.auth.sealPayload(next)
    await this.audit.record({
      actor: opsActor(this.auth.opsEmail),
      action: "ops.impersonate.start",
      resource: "ops",
      metadata: {
        organizationId: row.organizationId,
        memberId: row.memberId,
        targetUserId: row.userId,
      },
    })
    return {
      session: opsPayloadToSession(next, this.auth.opsEmail, user),
      sealed,
    }
  }

  async stopImpersonate(
    headers: Headers
  ): Promise<{ session: Session; sealed: string }> {
    const payload = this.requireOps(headers)
    const previousUserId = payload.impersonateUserId
    const previousMemberId = payload.impersonateMemberId
    const next: OpsCookiePayload = {
      ...payload,
      impersonateUserId: null,
      impersonateMemberId: null,
    }
    const sealed = this.auth.sealPayload(next)
    await this.audit.record({
      actor: opsActor(this.auth.opsEmail),
      action: "ops.impersonate.stop",
      resource: "ops",
      metadata: {
        previousUserId: previousUserId ?? null,
        previousMemberId: previousMemberId ?? null,
      },
    })
    return {
      session: opsPayloadToSession(next, this.auth.opsEmail),
      sealed,
    }
  }
}
