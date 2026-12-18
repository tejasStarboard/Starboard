import { InjectionToken, type JsonObject } from "@workspace/module-kit"

export type UsageRecordInput = {
  tenantId: string
  metric: string
  quantity?: number
  properties?: JsonObject
  at?: Date
}

export type UsageSumInput = {
  tenantId: string
  metric: string
  from: Date
  to: Date
}

export interface UsagePort {
  record(input: UsageRecordInput): Promise<void>
  sum(input: UsageSumInput): Promise<number>
}

export const UsageToken = new InjectionToken<UsagePort>("UsagePort")
