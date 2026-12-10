import type { MemberListItem, MemberService } from "../services/member.service"

export class MemberManager {
  constructor(private readonly memberService: MemberService) {}

  listMembers(organizationId: string): Promise<MemberListItem[]> {
    return this.memberService.listMembers(organizationId)
  }
}
