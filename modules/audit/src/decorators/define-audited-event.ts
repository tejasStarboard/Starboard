import { registerAuditEvent } from "../registry"
import { Audited, type AuditedOptions } from "./audited"

export type AuditedEventDefaults = Pick<
  AuditedOptions,
  "action" | "resource" | "actor" | "onError"
> & {
  /** Optional label for uniqueness error messages (e.g. package path). */
  source?: string
}

/** Per-call overrides — action/resource stay fixed on the named event. */
export type AuditedEventCallOptions<
  Args extends unknown[] = unknown[],
  Result = unknown,
> = Omit<AuditedOptions<Args, Result>, "action" | "resource">

/**
 * Bind a stable audit action/resource once per module event.
 * Registers the pair for monorepo uniqueness checks.
 *
 * @example
 * ```ts
 * export const AuditAiChat = defineAuditedEvent({
 *   action: "ai.chat",
 *   resource: "ai",
 * })
 *
 * @AuditAiChat({ getMetadata: ..., when: ... })
 * async chat() {}
 * ```
 */
export function defineAuditedEvent(defaults: AuditedEventDefaults) {
  registerAuditEvent({
    action: defaults.action,
    resource: defaults.resource,
    source: defaults.source,
  })

  return function AuditEvent<Args extends unknown[], Result>(
    options: AuditedEventCallOptions<Args, Result> = {}
  ) {
    return Audited<Args, Result>({
      action: defaults.action,
      resource: defaults.resource,
      actor: options.actor ?? defaults.actor,
      onError: options.onError ?? defaults.onError,
      getMetadata: options.getMetadata,
      when: options.when,
    })
  }
}
