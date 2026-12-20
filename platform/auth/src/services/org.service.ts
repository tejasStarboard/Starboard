import type { AuthPort, PermissionChecker, Session } from "@workspace/auth"
import { members, organizations, type Db } from "@workspace/db"
import { and, eq } from "drizzle-orm"

export type OrganizationSummary = {
  id: string
  name: string
  slug: string
  memberId: string
}

export class OrgService {
  constructor(
    private readonly db: Db,
    private readonly auth: AuthPort,
    private readonly permissions: PermissionChecker
  ) {}

  async listForUser(userId: string): Promise<OrganizationSummary[]> {
    const rows = await this.db
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
        memberId: members.id,
      })
      .from(members)
      .innerJoin(organizations, eq(organizations.id, members.organizationId))
      .where(eq(members.userId, userId))

    return rows
  }

  async bindTenantMembership(
    headers: Headers,
    session: Session
  ): Promise<Session> {
    if (session.isSuperAdmin || session.activeOrganizationId) {
      return session
    }

    const [match] = await this.db
      .select({
        id: members.id,
        organizationId: members.organizationId,
      })
      .from(members)
      .where(eq(members.userId, session.user.id))
      .limit(1)

    if (!match) return session

    return this.auth.setActiveMembership(headers, {
      organizationId: match.organizationId,
      memberId: match.id,
    })
  }

  async setActiveOrganization(
    headers: Headers,
    input: { userId: string; organizationId: string }
  ): Promise<Session> {
    const [match] = await this.db
      .select({
        id: members.id,
        organizationId: members.organizationId,
      })
      .from(members)
      .where(
        and(
          eq(members.userId, input.userId),
          eq(members.organizationId, input.organizationId)
        )
      )
      .limit(1)

    if (!match) {
      throw new Error("forbidden")
    }

    return this.auth.setActiveMembership(headers, {
      organizationId: match.organizationId,
      memberId: match.id,
    })
  }

  listPermissions(input: {
    userId: string
    organizationId: string
    memberId?: string | null
  }): Promise<string[]> {
    return this.permissions.listPermissions(input)
  }

  getPermissionsSnapshot(input: {
    userId: string
    organizationId: string
    memberId?: string | null
  }) {
    return this.permissions.getPermissionsSnapshot(input)
  }

  getPermissionsEtag(input: {
    userId: string
    organizationId: string
    memberId?: string | null
  }) {
    return this.permissions.getPermissionsEtag(input)
  }
}
