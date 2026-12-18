import type {
  BillingCheckoutSession,
  BillingEntitlements,
  BillingEvent,
  BillingPort,
} from "../port"

/** Local stub — fake checkout / portal URLs and webhook handling. */
export class MemoryBillingAdapter implements BillingPort {
  #seq = 0
  readonly handledEvents: BillingEvent[] = []
  entitlements: BillingEntitlements = { plan: "free", seats: 5 }

  async createCheckoutSession(input: {
    customerId: string
    priceId: string
    successUrl: string
    cancelUrl: string
  }): Promise<BillingCheckoutSession> {
    const id = `cs_mem_${++this.#seq}`
    return {
      id,
      url: `${input.successUrl}?session_id=${id}&price=${input.priceId}`,
    }
  }

  async createCustomerPortalSession(input: {
    customerId: string
    returnUrl: string
  }): Promise<{ url: string }> {
    return {
      url: `${input.returnUrl}?portal=1&customer=${input.customerId}`,
    }
  }

  async constructWebhookEvent(
    rawBody: string,
    _signature: string
  ): Promise<BillingEvent> {
    let parsed: { id?: string; type?: string; data?: unknown } = {}
    try {
      parsed = JSON.parse(rawBody) as typeof parsed
    } catch {
      parsed = {}
    }
    return {
      id: parsed.id ?? `evt_mem_${++this.#seq}`,
      type: parsed.type ?? "memory.test",
      data: parsed.data ?? parsed,
    }
  }

  async handleWebhookEvent(event: BillingEvent): Promise<{ handled: boolean }> {
    this.handledEvents.push(event)
    return { handled: true }
  }

  async getEntitlements(_input: {
    customerId?: string
    orgId?: string
  }): Promise<BillingEntitlements> {
    return { ...this.entitlements }
  }
}
