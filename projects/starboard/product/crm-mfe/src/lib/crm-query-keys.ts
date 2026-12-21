export const crmKeys = {
  all: ["crm"] as const,
  list: (kind: string, filters: Record<string, string | undefined>) =>
    [...crmKeys.all, kind, "list", filters] as const,
  detail: (kind: string, id: string) =>
    [...crmKeys.all, kind, "detail", id] as const,
  related: (accountId: string) =>
    [...crmKeys.all, "related", accountId] as const,
  members: (campaignId: string) =>
    [...crmKeys.all, "campaign-members", campaignId] as const,
  search: (q: string) => [...crmKeys.all, "search", q] as const,
}
