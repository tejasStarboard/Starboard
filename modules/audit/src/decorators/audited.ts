import type { JsonObject } from "@workspace/module-kit"

import type { AuditPort } from "../port"

/** Classes that opt into `@Audited` must expose the injected audit port. */
export type Auditable = {
  readonly audit: AuditPort
}

export type AuditedOptions<
  Args extends unknown[] = unknown[],
  Result = unknown,
> = {
  action: string
  resource?: string
  actor?: string | null
  /** Build metadata from method args + result. */
  getMetadata?: (args: Args, result: Result) => JsonObject | undefined
  /** Skip recording when this returns false (e.g. stub responses). */
  when?: (args: Args, result: Result) => boolean
  /**
   * Also record when the method throws.
   * Metadata uses `getMetadata` with `result` undefined; error message is added.
   */
  onError?: boolean
}

/**
 * Method decorator — like Python `@audit.record`.
 * Requires `this.audit: AuditPort` (inject via constructor).
 *
 * @example
 * ```ts
 * class AiService implements Auditable {
 *   constructor(readonly audit: AuditPort) {}
 *
 *   @Audited({ action: "ai.chat", resource: "ai" })
 *   async chat(messages: Message[]) { ... }
 * }
 * ```
 */
export function Audited<Args extends unknown[], Result>(
  options: AuditedOptions<Args, Result>
) {
  return function auditedDecorator<This extends Auditable>(
    original: (this: This, ...args: Args) => Promise<Result>,
    _context: ClassMethodDecoratorContext<
      This,
      (this: This, ...args: Args) => Promise<Result>
    >
  ) {
    return async function auditedMethod(
      this: This,
      ...args: Args
    ): Promise<Result> {
      try {
        const result = await original.call(this, ...args)

        if (options.when && !options.when(args, result)) {
          return result
        }

        await this.audit.record({
          action: options.action,
          resource: options.resource,
          actor: options.actor,
          metadata: options.getMetadata?.(args, result),
        })

        return result
      } catch (error) {
        if (options.onError) {
          const message = error instanceof Error ? error.message : String(error)
          await this.audit.record({
            action: options.action,
            resource: options.resource,
            actor: options.actor,
            metadata: {
              ...(options.getMetadata?.(args, undefined as Result) ?? {}),
              error: message,
            },
          })
        }
        throw error
      }
    }
  }
}
