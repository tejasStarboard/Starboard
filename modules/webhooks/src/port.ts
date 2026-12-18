import { InjectionToken, type JsonObject } from "@workspace/module-kit"

export type DeliverWebhookInput = {
  url: string
  event: string
  payload: JsonObject
  secret?: string
}

export type DeliverWebhookResult = {
  id: string
  status: "delivered" | "failed" | "recorded"
  attempts: number
  lastError?: string
}

export interface WebhooksPort {
  deliver(input: DeliverWebhookInput): Promise<DeliverWebhookResult>
}

export const WebhooksToken = new InjectionToken<WebhooksPort>("WebhooksPort")
