import { user } from "@workspace/db/schema/auth"
import { inArray, sql } from "drizzle-orm"
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js"

/**
 * Grant is_superadmin for allowlisted emails that already exist in auth.user.
 * Does not revoke grants that were made via the console.
 */
export async function syncSuperadminAllowlist(
  db: PostgresJsDatabase<Record<string, unknown>>,
  emails: string[]
): Promise<{ granted: string[]; missing: string[] }> {
  const normalized = [
    ...new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean)),
  ]
  if (normalized.length === 0) {
    return { granted: [], missing: [] }
  }

  const existing = await db
    .select({ id: user.id, email: user.email, isSuperAdmin: user.isSuperAdmin })
    .from(user)
    .where(inArray(sql<string>`lower(${user.email})`, normalized))

  const found = new Set(existing.map((row) => row.email.toLowerCase()))
  const missing = normalized.filter((email) => !found.has(email))
  const toGrant = existing.filter((row) => !row.isSuperAdmin)

  if (toGrant.length > 0) {
    await db
      .update(user)
      .set({ isSuperAdmin: true, updatedAt: new Date() })
      .where(
        inArray(
          user.id,
          toGrant.map((row) => row.id)
        )
      )
  }

  return {
    granted: existing.map((row) => row.email),
    missing,
  }
}
