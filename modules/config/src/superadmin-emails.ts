/** Normalize SUPERADMIN_EMAILS / legacy SUPERADMIN_EMAIL into a unique allowlist. */
export function resolveSuperadminEmails(env: {
  SUPERADMIN_EMAILS?: string
  SUPERADMIN_EMAIL?: string
}): string[] {
  const fromList = (env.SUPERADMIN_EMAILS ?? "")
    .split(",")
    .map((part) => part.trim().toLowerCase())
    .filter(Boolean)

  if (fromList.length > 0) {
    return [...new Set(fromList)]
  }

  const single = env.SUPERADMIN_EMAIL?.trim().toLowerCase()
  return single ? [single] : []
}
