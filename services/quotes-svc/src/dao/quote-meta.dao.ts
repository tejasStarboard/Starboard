import type { Db } from "@workspace/db"
import { quoteRecords } from "@workspace/db/schema/quotes"
import { eq } from "drizzle-orm"

export class QuoteMetaDao {
  constructor(private readonly db: Db) {}

  async listCustomers(orgId: string): Promise<string[]> {
    const rows = await this.db
      .select({ name: quoteRecords.customerNameSnapshot })
      .from(quoteRecords)
      .where(eq(quoteRecords.orgId, orgId))

    const names = new Map<string, string>()
    for (const row of rows) {
      const name = row.name?.trim()
      if (name) names.set(name.toLowerCase(), name)
    }
    return [...names.values()].sort((a, b) => a.localeCompare(b))
  }

  async listLabels(orgId: string): Promise<string[]> {
    const rows = await this.db
      .select({ labels: quoteRecords.labels })
      .from(quoteRecords)
      .where(eq(quoteRecords.orgId, orgId))

    const labels = new Map<string, string>()
    for (const row of rows) {
      for (const label of row.labels ?? []) {
        const trimmed = label.trim()
        if (trimmed) labels.set(trimmed.toLowerCase(), trimmed)
      }
    }
    return [...labels.values()].sort((a, b) => a.localeCompare(b))
  }
}
