import type { Throwable } from "@workspace/module-kit"

import type { ObservabilityPort } from "../port"

export class NoopObservabilityAdapter implements ObservabilityPort {
  captureException(error: Throwable): void {
    console.error("[observability]", error)
  }

  captureMessage(
    message: string,
    level: "info" | "warning" | "error" = "info"
  ): void {
    console[level === "error" ? "error" : "info"](`[observability] ${message}`)
  }
}
