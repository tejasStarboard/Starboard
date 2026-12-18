import type { UsagePort, UsageRecordInput, UsageSumInput } from "../port"

type Entry = {
  tenantId: string
  metric: string
  quantity: number
  at: Date
  properties?: UsageRecordInput["properties"]
}

export class MemoryUsageAdapter implements UsagePort {
  readonly events: Entry[] = []

  async record(input: UsageRecordInput): Promise<void> {
    this.events.push({
      tenantId: input.tenantId,
      metric: input.metric,
      quantity: input.quantity ?? 1,
      at: input.at ?? new Date(),
      properties: input.properties,
    })
  }

  async sum(input: UsageSumInput): Promise<number> {
    return this.events
      .filter(
        (e) =>
          e.tenantId === input.tenantId &&
          e.metric === input.metric &&
          e.at >= input.from &&
          e.at <= input.to
      )
      .reduce((acc, e) => acc + e.quantity, 0)
  }
}
