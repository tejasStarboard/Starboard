import {
  members,
  roles,
  user,
  type MemberRow,
  type RoleRow,
  type UserRow,
} from "@workspace/db/auth-schema"
import type { Db } from "@workspace/db"
import { and, asc, eq, sql } from "drizzle-orm"

export type MemberListRecord = {
  id: string
  userId: string
  name: string
  email: string
  image: string | null
  roleId: string
  roleKey: string
  roleName: string
  joinedAt: Date
}

export type RoleRecord = {
  id: string
  key: string
  name: string
}

export interface MemberDao {
  listByOrganization(organizationId: string): Promise<MemberListRecord[]>
  getById(
    organizationId: string,
    memberId: string
  ): Promise<MemberListRecord | null>
  listRoles(organizationId: string): Promise<RoleRecord[]>
  getRole(organizationId: string, roleId: string): Promise<RoleRecord | null>
  countOwners(organizationId: string): Promise<number>
  updateRole(
    organizationId: string,
    memberId: string,
    roleId: string
  ): Promise<MemberListRecord | null>
  deleteMember(organizationId: string, memberId: string): Promise<boolean>
}

type MemberListRow = Pick<MemberRow, "id" | "userId" | "roleId"> &
  Pick<UserRow, "name" | "email" | "image"> & {
    roleKey: RoleRow["key"]
    roleName: RoleRow["name"]
    joinedAt: MemberRow["createdAt"]
  }

function mapMember(row: MemberListRow): MemberListRecord {
  return {
    id: row.id,
    userId: row.userId,
    name: row.name,
    email: row.email,
    image: row.image,
    roleId: row.roleId,
    roleKey: row.roleKey,
    roleName: row.roleName,
    joinedAt: row.joinedAt,
  }
}

const memberSelect = {
  id: members.id,
  userId: members.userId,
  name: user.name,
  email: user.email,
  image: user.image,
  roleId: members.roleId,
  roleKey: roles.key,
  roleName: roles.name,
  joinedAt: members.createdAt,
}

export const MemberDao = class implements MemberDao {
  constructor(private readonly db: Db) {}

  async listByOrganization(
    organizationId: string
  ): Promise<MemberListRecord[]> {
    const rows = await this.db
      .select(memberSelect)
      .from(members)
      .innerJoin(user, eq(user.id, members.userId))
      .innerJoin(roles, eq(roles.id, members.roleId))
      .where(eq(members.organizationId, organizationId))
      .orderBy(asc(user.name), asc(members.createdAt))

    return rows.map(mapMember)
  }

  async getById(
    organizationId: string,
    memberId: string
  ): Promise<MemberListRecord | null> {
    const [row] = await this.db
      .select(memberSelect)
      .from(members)
      .innerJoin(user, eq(user.id, members.userId))
      .innerJoin(roles, eq(roles.id, members.roleId))
      .where(
        and(
          eq(members.organizationId, organizationId),
          eq(members.id, memberId)
        )
      )
      .limit(1)

    return row ? mapMember(row) : null
  }

  async listRoles(organizationId: string): Promise<RoleRecord[]> {
    return this.db
      .select({
        id: roles.id,
        key: roles.key,
        name: roles.name,
      })
      .from(roles)
      .where(eq(roles.organizationId, organizationId))
      .orderBy(asc(roles.name))
  }

  async getRole(
    organizationId: string,
    roleId: string
  ): Promise<RoleRecord | null> {
    const [row] = await this.db
      .select({
        id: roles.id,
        key: roles.key,
        name: roles.name,
      })
      .from(roles)
      .where(
        and(eq(roles.organizationId, organizationId), eq(roles.id, roleId))
      )
      .limit(1)
    return row ?? null
  }

  async countOwners(organizationId: string): Promise<number> {
    const [row] = await this.db
      .select({ count: sql<number>`count(*)::int` })
      .from(members)
      .innerJoin(roles, eq(roles.id, members.roleId))
      .where(
        and(eq(members.organizationId, organizationId), eq(roles.key, "owner"))
      )
    return row?.count ?? 0
  }

  async updateRole(
    organizationId: string,
    memberId: string,
    roleId: string
  ): Promise<MemberListRecord | null> {
    const [updated] = await this.db
      .update(members)
      .set({ roleId })
      .where(
        and(
          eq(members.organizationId, organizationId),
          eq(members.id, memberId)
        )
      )
      .returning({ id: members.id })
    if (!updated) return null
    return this.getById(organizationId, memberId)
  }

  async deleteMember(
    organizationId: string,
    memberId: string
  ): Promise<boolean> {
    const deleted = await this.db
      .delete(members)
      .where(
        and(
          eq(members.organizationId, organizationId),
          eq(members.id, memberId)
        )
      )
      .returning({ id: members.id })
    return deleted.length > 0
  }
}
