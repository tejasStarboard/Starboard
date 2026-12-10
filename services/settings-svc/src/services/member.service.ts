import type { StoragePort } from "@workspace/storage"

import type { MemberDao } from "../dao/member.dao"

export type MemberListItem = {
  id: string
  userId: string
  name: string
  email: string
  imageUrl: string | null
  role: string
  roleKey: string
  joinedAt: string
}

export class MemberService {
  constructor(
    private readonly dao: MemberDao,
    private readonly storage: StoragePort | null = null
  ) {}

  async listMembers(organizationId: string): Promise<MemberListItem[]> {
    const rows = await this.dao.listByOrganization(organizationId)

    return Promise.all(
      rows.map(async (row) => {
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
          roleKey: row.roleKey,
          joinedAt: row.joinedAt.toISOString(),
        }
      })
    )
  }
}
