import { InjectionToken, type AttributeMap } from "@workspace/module-kit"

export type FlagContext = {
  userId?: string
  attributes?: AttributeMap
}

export type FlagAttributeRule = {
  attribute: string
  operator: "eq" | "contains"
  value: string
}

export type FlagDefinition = {
  key: string
  /** Default when no targeting rule matches. */
  enabled: boolean
  description?: string
  /** 0–100 sticky rollout when `context.userId` is present. */
  percentage?: number
  allowUserIds?: string[]
  attributeRules?: FlagAttributeRule[]
}

export interface FeatureFlagsPort {
  isEnabled(key: string, context?: FlagContext): Promise<boolean>
  getFlag(key: string): Promise<FlagDefinition | null>
  listFlags(): Promise<FlagDefinition[]>
  upsertFlag(flag: FlagDefinition): Promise<FlagDefinition>
  deleteFlag(key: string): Promise<void>
}

export const FeatureFlagsToken = new InjectionToken<FeatureFlagsPort>(
  "FeatureFlagsPort"
)
