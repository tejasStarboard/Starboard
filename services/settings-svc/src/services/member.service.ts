import type { StoragePort } from "@workspace/storage"

import type { MemberDao, MemberListRecord, RoleRecord } from "../dao/member.dao"

export type MemberListItem = {
  id: string
  userId: string
  name: string
  email: string
  imageUrl: string | null
  role: string
  roleId: string
  roleKey: string
  joinedAt: string
}

export class MemberServiceError extends Error {
  constructor(
    readonly code:
      | "not_found"
      | "invalid_role"
      | "last_owner"
      | "cannot_remove_self",
    message: string
  ) {
    super(message)
    this.name = "MemberServiceError"
  }
}

export class MemberService {
  constructor(
    private readonly dao: MemberDao,
    private readonly storage: StoragePort | null = null
  ) {}

  async listMembers(organizationId: string): Promise<MemberListItem[]> {
    const rows = await this.dao.listByOrganization(organizationId)
    return Promise.all(rows.map((row) => this.toItem(row)))
  }

  async getMember(
    organizationId: string,
    memberId: string
  ): Promise<MemberListItem> {
    const row = await this.dao.getById(organizationId, memberId)
    if (!row) {
      throw new MemberServiceError("not_found", "Member not found")
    }
    return this.toItem(row)
  }

  listRoles(organizationId: string): Promise<RoleRecord[]> {
    return this.dao.listRoles(organizationId)
  }

  async updateMemberRole(input: {
    organizationId: string
    memberId: string
    roleId: string
  }): Promise<MemberListItem> {
    const member = await this.dao.getById(input.organizationId, input.memberId)
    if (!member) {
      throw new MemberServiceError("not_found", "Member not found")
    }
    const role = await this.dao.getRole(input.organizationId, input.roleId)
    if (!role) {
      throw new MemberServiceError("invalid_role", "Role not found")
    }
    if (member.roleKey === "owner" && role.key !== "owner") {
      const owners = await this.dao.countOwners(input.organizationId)
      if (owners <= 1) {
        throw new MemberServiceError(
          "last_owner",
          "Keep at least one owner on the team"
        )
      }
    }
    const updated = await this.dao.updateRole(
      input.organizationId,
      input.memberId,
      input.roleId
    )
    if (!updated) {
      throw new MemberServiceError("not_found", "Member not found")
    }
    return this.toItem(updated)
  }

  async removeMember(input: {
    organizationId: string
    memberId: string
    actorUserId: string
  }): Promise<void> {
    const member = await this.dao.getById(input.organizationId, input.memberId)
    if (!member) {
      throw new MemberServiceError("not_found", "Member not found")
    }
    if (member.userId === input.actorUserId) {
      throw new MemberServiceError(
        "cannot_remove_self",
        "You cannot remove yourself from the team"
      )
    }
    if (member.roleKey === "owner") {
      const owners = await this.dao.countOwners(input.organizationId)
      if (owners <= 1) {
        throw new MemberServiceError(
          "last_owner",
          "Keep at least one owner on the team"
        )
      }
    }
    const deleted = await this.dao.deleteMember(
      input.organizationId,
      input.memberId
    )
    if (!deleted) {
      throw new MemberServiceError("not_found", "Member not found")
    }
  }

  private async toItem(row: MemberListRecord): Promise<MemberListItem> {
    const imageUrl =
      row.image && this.storage
        ? await this.storage.getSignedGetUrl(row.image, 60 * 60)
        : null

    return {
      id: row.id,
      userId: row.userId,
      name: row.name,
      email: row.email,
      imageUrl,
      role: row.roleName,
      roleId: row.roleId,
      roleKey: row.roleKey,
      joinedAt: row.joinedAt.toISOString(),
    }
  }
}
