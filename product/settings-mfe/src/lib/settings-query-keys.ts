export const settingsKeys = {
  all: ["settings"] as const,
  company: (orgId: string) =>
    [...settingsKeys.all, "company", orgId] as const,
  profile: (userId: string) =>
    [...settingsKeys.all, "profile", userId] as const,
  carriers: (orgId: string) =>
    [...settingsKeys.all, "carriers", orgId] as const,
  members: (orgId: string) =>
    [...settingsKeys.all, "members", orgId] as const,
  roles: (orgId: string) => [...settingsKeys.all, "roles", orgId] as const,
  pricingTiers: ["settings", "pricing-tiers"] as const,
}
