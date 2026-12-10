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

export interface MemberDao {
  listByOrganization(organizationId: string): Promise<MemberListRecord[]>
}
