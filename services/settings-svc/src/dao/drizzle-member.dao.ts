import { members, roles, user } from "@workspace/db/auth-schema"
import type { Db } from "@workspace/db"
import { asc, eq } from "drizzle-orm"

import type { MemberDao, MemberListRecord } from "./member.dao"

export class DrizzleMemberDao implements MemberDao {
  constructor(private readonly db: Db) {}

  async listByOrganization(
    organizationId: string
  ): Promise<MemberListRecord[]> {
    const rows = await this.db
      .select({
        id: members.id,
        userId: members.userId,
        name: user.name,
        email: user.email,
        image: user.image,
        roleId: members.roleId,
        roleKey: roles.key,
        roleName: roles.name,
        joinedAt: members.createdAt,
      })
      .from(members)
      .innerJoin(user, eq(user.id, members.userId))
      .innerJoin(roles, eq(roles.id, members.roleId))
      .where(eq(members.organizationId, organizationId))
      .orderBy(asc(user.name), asc(members.createdAt))

    return rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      name: row.name,
      email: row.email,
      image: row.image,
      roleId: row.roleId,
      roleKey: row.roleKey,
      roleName: row.roleName,
      joinedAt: row.joinedAt,
    }))
  }
}
