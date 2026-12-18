import type {
  DeliverWebhookInput,
  DeliverWebhookResult,
  WebhooksPort,
} from "../port"

export type MemoryWebhookDelivery = DeliverWebhookInput & DeliverWebhookResult

export class MemoryWebhooksAdapter implements WebhooksPort {
  readonly deliveries: MemoryWebhookDelivery[] = []
  #seq = 0

  async deliver(input: DeliverWebhookInput): Promise<DeliverWebhookResult> {
    const result: DeliverWebhookResult = {
      id: `wh_mem_${++this.#seq}`,
      status: "recorded",
      attempts: 0,
    }
    this.deliveries.push({ ...input, ...result })
    return result
  }
}
