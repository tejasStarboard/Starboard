import { usageEvents, type Db } from "@workspace/db"
import { and, eq, gte, lte, sql } from "drizzle-orm"

import type { UsagePort, UsageRecordInput, UsageSumInput } from "../port"

export class DrizzleUsageAdapter implements UsagePort {
  constructor(private readonly db: Db) {}

  async record(input: UsageRecordInput): Promise<void> {
    await this.db.insert(usageEvents).values({
      tenantId: input.tenantId,
      metric: input.metric,
      quantity: input.quantity ?? 1,
      properties: input.properties,
      at: input.at ?? new Date(),
    })
  }

  async sum(input: UsageSumInput): Promise<number> {
    const [row] = await this.db
      .select({
        total: sql<number>`coalesce(sum(${usageEvents.quantity}), 0)`,
      })
      .from(usageEvents)
      .where(
        and(
          eq(usageEvents.tenantId, input.tenantId),
          eq(usageEvents.metric, input.metric),
          gte(usageEvents.at, input.from),
          lte(usageEvents.at, input.to)
        )
      )
    return Number(row?.total ?? 0)
  }
}
