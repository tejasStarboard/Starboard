import * as Sentry from "@sentry/node"
import type { AttributeMap, Throwable } from "@workspace/module-kit"

import type { ObservabilityPort } from "../port"

export type SentryObservabilityOptions = {
  dsn: string
  environment?: string
}

/** Narrow Sentry surface so a fake can be injected in tests. */
export type SentryClient = {
  captureException(error: Error, hint?: { extra?: AttributeMap }): void
  captureMessage(message: string, level?: "info" | "warning" | "error"): void
}

function toError(error: Throwable): Error {
  return error instanceof Error ? error : new Error(error)
}

export class SentryObservabilityAdapter implements ObservabilityPort {
  constructor(private readonly client: SentryClient) {}

  static fromOptions(
    options: SentryObservabilityOptions
  ): SentryObservabilityAdapter {
    Sentry.init({
      dsn: options.dsn,
      environment: options.environment,
    })
    return new SentryObservabilityAdapter({
      captureException(error, hint) {
        Sentry.captureException(error, { extra: hint?.extra })
      },
      captureMessage(message, level) {
        Sentry.captureMessage(message, level)
      },
    })
  }

  captureException(error: Throwable, context?: AttributeMap): void {
    this.client.captureException(toError(error), { extra: context })
  }

  captureMessage(
    message: string,
    level: "info" | "warning" | "error" = "info"
  ): void {
    this.client.captureMessage(message, level)
  }
}
