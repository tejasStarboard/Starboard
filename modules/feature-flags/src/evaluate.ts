import type { FlagContext, FlagDefinition } from "./port"

/** Stable 0–99 bucket for percentage rollouts. */
export function rolloutBucket(flagKey: string, userId: string): number {
  let hash = 2166136261
  const input = `${flagKey}:${userId}`
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return (hash >>> 0) % 100
}

function attributeMatches(flag: FlagDefinition, context: FlagContext): boolean {
  const rules = flag.attributeRules
  if (!rules || rules.length === 0) return true

  const attributes = context.attributes ?? {}
  return rules.every((rule) => {
    const raw = attributes[rule.attribute]
    if (raw === null || raw === undefined) return false
    const value = String(raw)
    if (rule.operator === "eq") return value === rule.value
    return value.includes(rule.value)
  })
}

/**
 * Pure evaluation — shared by memory adapter and the platform service.
 *
 * Order: missing → false; allowlist hit → true; attribute rules must pass;
 * percentage (with userId) → bucket; else default `enabled`.
 */
export function evaluateFlag(
  flag: FlagDefinition | null | undefined,
  context: FlagContext = {}
): boolean {
  if (!flag) return false

  if (
    context.userId &&
    flag.allowUserIds &&
    flag.allowUserIds.includes(context.userId)
  ) {
    return true
  }

  if (!attributeMatches(flag, context)) {
    return false
  }

  if (
    typeof flag.percentage === "number" &&
    context.userId &&
    flag.percentage >= 0
  ) {
    return rolloutBucket(flag.key, context.userId) < flag.percentage
  }

  return flag.enabled
}
