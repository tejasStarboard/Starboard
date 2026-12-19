export const adminKeys = {
  apiKeys: (orgId: string | null) => ["admin", "api-keys", orgId] as const,
  vault: (prefix: string) => ["admin", "vault", prefix] as const,
  webhooks: () => ["admin", "webhooks"] as const,
  banner: () => ["admin", "messaging", "banner"] as const,
  announcements: () => ["admin", "messaging", "announcements"] as const,
  billing: (orgId: string | null) => ["admin", "billing", orgId] as const,
  org: (orgId: string) => ["admin", "org", orgId] as const,
  orgMembers: (orgId: string) => ["admin", "org", orgId, "members"] as const,
  orgInvites: (orgId: string) => ["admin", "org", orgId, "invites"] as const,
  health: () => ["admin", "health"] as const,
  superadmins: () => ["admin", "superadmins"] as const,
}
