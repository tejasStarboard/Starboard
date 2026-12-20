import type { PermissionChecker } from "@workspace/auth"
import type { BillingPort } from "@workspace/billing"
import type { EmailPort } from "@workspace/email"
import { invitations, members, roles, user, type Db } from "@workspace/db"
import { and, count, eq, isNull, sql } from "drizzle-orm"

export type InvitationSummary = {
  id: string
  organizationId: string
  email: string
  roleId: string
  expiresAt: string
  acceptedAt: string | null
  createdAt: string
}

export class InviteService {
  constructor(
    private readonly db: Db,
    private readonly permissions: PermissionChecker,
    private readonly email: EmailPort,
    private readonly billing: BillingPort
  ) {}

  async listForOrg(organizationId: string): Promise<InvitationSummary[]> {
    const rows = await this.db
      .select({
        id: invitations.id,
        organizationId: invitations.organizationId,
        email: invitations.email,
        roleId: invitations.roleId,
        expiresAt: invitations.expiresAt,
        acceptedAt: invitations.acceptedAt,
        createdAt: invitations.createdAt,
      })
      .from(invitations)
      .where(eq(invitations.organizationId, organizationId))

    return rows.map((r) => ({
      id: r.id,
      organizationId: r.organizationId,
      email: r.email,
      roleId: r.roleId,
      expiresAt: r.expiresAt.toISOString(),
      acceptedAt: r.acceptedAt?.toISOString() ?? null,
      createdAt: r.createdAt.toISOString(),
    }))
  }

  async createInvite(input: {
    organizationId: string
    email: string
    roleId?: string
    invitedByUserId: string
  }): Promise<InvitationSummary & { token: string }> {
    const allowed = await this.permissions.hasPermission({
      userId: input.invitedByUserId,
      organizationId: input.organizationId,
      permission: "members:manage",
    })
    if (!allowed) {
      throw new Error("forbidden")
    }

    return this.insertInvite(input)
  }

  async createInviteAsAdmin(input: {
    organizationId: string
    email: string
    roleId?: string
    invitedByUserId: string
  }): Promise<InvitationSummary & { token: string }> {
    return this.insertInvite({ ...input, defaultRoleKey: "owner" })
  }

  private async insertInvite(input: {
    organizationId: string
    email: string
    roleId?: string
    invitedByUserId: string
    defaultRoleKey?: "owner" | "member"
  }): Promise<InvitationSummary & { token: string }> {
    await this.assertInviteeAvailable(input.email, input.organizationId)
    await this.assertSeatAvailable(input.organizationId, {
      includePending: true,
    })

    let roleId = input.roleId
    if (!roleId) {
      const [memberRole] = await this.db
        .select({ id: roles.id })
        .from(roles)
        .where(
          and(
            eq(roles.organizationId, input.organizationId),
            eq(roles.key, input.defaultRoleKey ?? "member")
          )
        )
        .limit(1)
      if (!memberRole) throw new Error("member_role_missing")
      roleId = memberRole.id
    }

    const token =
      crypto.randomUUID().replace(/-/g, "") +
      crypto.randomUUID().replace(/-/g, "")
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

    const [row] = await this.db
      .insert(invitations)
      .values({
        organizationId: input.organizationId,
        email: input.email.trim().toLowerCase(),
        roleId,
        token,
        invitedByUserId: input.invitedByUserId,
        expiresAt,
      })
      .returning()

    if (!row) throw new Error("invite_create_failed")

    await this.email.send({
      to: row.email,
      subject: "You're invited",
      text: `You have been invited to an organization. Accept with token: ${token}`,
    })

    return {
      id: row.id,
      organizationId: row.organizationId,
      email: row.email,
      roleId: row.roleId,
      expiresAt: row.expiresAt.toISOString(),
      acceptedAt: null,
      createdAt: row.createdAt.toISOString(),
      token,
    }
  }

  async acceptInvite(input: {
    token: string
    userId: string
    userEmail: string
  }): Promise<{ organizationId: string; memberId: string }> {
    const [invite] = await this.db
      .select()
      .from(invitations)
      .where(eq(invitations.token, input.token))
      .limit(1)

    if (!invite || invite.acceptedAt) {
      throw new Error("invite_invalid")
    }
    if (invite.expiresAt.getTime() < Date.now()) {
      throw new Error("invite_expired")
    }
    if (invite.email.toLowerCase() !== input.userEmail.toLowerCase()) {
      throw new Error("invite_email_mismatch")
    }

    await this.assertSeatAvailable(invite.organizationId, {
      includePending: false,
    })

    const [existing] = await this.db
      .select({
        id: members.id,
        organizationId: members.organizationId,
      })
      .from(members)
      .where(eq(members.userId, input.userId))
      .limit(1)

    if (existing) {
      if (existing.organizationId !== invite.organizationId) {
        throw new Error("already_in_org")
      }
      await this.db
        .update(invitations)
        .set({ acceptedAt: new Date() })
        .where(eq(invitations.id, invite.id))
      return { organizationId: invite.organizationId, memberId: existing.id }
    }

    const [member] = await this.db
      .insert(members)
      .values({
        organizationId: invite.organizationId,
        userId: input.userId,
        roleId: invite.roleId,
      })
      .returning()

    if (!member) throw new Error("member_create_failed")

    await this.db
      .update(invitations)
      .set({ acceptedAt: new Date() })
      .where(eq(invitations.id, invite.id))

    return {
      organizationId: invite.organizationId,
      memberId: member.id,
    }
  }

  private async assertInviteeAvailable(
    email: string,
    organizationId: string
  ): Promise<void> {
    const [row] = await this.db
      .select({ id: user.id })
      .from(user)
      .where(sql`lower(${user.email}) = ${email.trim().toLowerCase()}`)
      .limit(1)
    if (!row) return

    const [membership] = await this.db
      .select({ organizationId: members.organizationId })
      .from(members)
      .where(eq(members.userId, row.id))
      .limit(1)
    if (membership && membership.organizationId !== organizationId) {
      throw new Error("already_in_org")
    }
  }

  private async assertSeatAvailable(
    organizationId: string,
    opts: { includePending: boolean }
  ): Promise<void> {
    const entitlements = await this.billing.getEntitlements({
      orgId: organizationId,
    })
    const seats = entitlements.seats
    if (seats == null) return

    const [memberCount] = await this.db
      .select({ value: count() })
      .from(members)
      .where(eq(members.organizationId, organizationId))

    let used = memberCount?.value ?? 0
    if (opts.includePending) {
      const [pendingCount] = await this.db
        .select({ value: count() })
        .from(invitations)
        .where(
          and(
            eq(invitations.organizationId, organizationId),
            isNull(invitations.acceptedAt)
          )
        )
      used += pendingCount?.value ?? 0
    }
    if (used >= seats) {
      throw new Error("seat_limit")
    }
  }
}
