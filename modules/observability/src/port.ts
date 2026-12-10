import {
  InjectionToken,
  type AttributeMap,
  type Throwable,
} from "@workspace/module-kit"

export interface ObservabilityPort {
  captureException(error: Throwable, context?: AttributeMap): void
  captureMessage(message: string, level?: "info" | "warning" | "error"): void
}

export const ObservabilityToken = new InjectionToken<ObservabilityPort>(
  "ObservabilityPort"
)
