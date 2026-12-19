import type { RoleRecord } from "../dao/member.dao"
import type { MemberListItem, MemberService } from "../services/member.service"

export class MemberManager {
  constructor(private readonly memberService: MemberService) {}

  listMembers(organizationId: string): Promise<MemberListItem[]> {
    return this.memberService.listMembers(organizationId)
  }

  getMember(
    organizationId: string,
    memberId: string
  ): Promise<MemberListItem> {
    return this.memberService.getMember(organizationId, memberId)
  }

  listRoles(organizationId: string): Promise<RoleRecord[]> {
    return this.memberService.listRoles(organizationId)
  }

  updateMemberRole(input: {
    organizationId: string
    memberId: string
    roleId: string
  }): Promise<MemberListItem> {
    return this.memberService.updateMemberRole(input)
  }

  removeMember(input: {
    organizationId: string
    memberId: string
    actorUserId: string
  }): Promise<void> {
    return this.memberService.removeMember(input)
  }
}
