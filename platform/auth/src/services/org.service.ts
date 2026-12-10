import type { AuthPort, PermissionChecker, Session } from "@workspace/auth"
import { members, organizations, type Db } from "@workspace/db"
import { and, eq } from "drizzle-orm"

import { createOrganizationWithDefaults } from "../lib/org-seed"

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

  async create(
    headers: Headers,
    input: { name: string; userId: string }
  ): Promise<{ organization: OrganizationSummary; session: Session }> {
    const seeded = await createOrganizationWithDefaults(this.db, {
      name: input.name,
      userId: input.userId,
    })

    const session = await this.auth.setActiveMembership(headers, {
      organizationId: seeded.organizationId,
      memberId: seeded.memberId,
    })

    const [org] = await this.db
      .select({
        id: organizations.id,
        name: organizations.name,
        slug: organizations.slug,
      })
      .from(organizations)
      .where(eq(organizations.id, seeded.organizationId))
      .limit(1)

    if (!org) throw new Error("organization missing after create")

    return {
      organization: {
        ...org,
        memberId: seeded.memberId,
      },
      session,
    }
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
