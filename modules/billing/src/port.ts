import { InjectionToken } from "@workspace/module-kit"

export type BillingCustomerId = string
export type BillingCheckoutSession = {
  id: string
  url: string
}

export type BillingEvent = {
  id: string
  type: string
  data: unknown
}

export type BillingEntitlements = {
  plan: string
  seats?: number
}

export interface BillingPort {
  createCheckoutSession(input: {
    customerId: BillingCustomerId
    priceId: string
    successUrl: string
    cancelUrl: string
  }): Promise<BillingCheckoutSession>
  createCustomerPortalSession(input: {
    customerId: BillingCustomerId
    returnUrl: string
  }): Promise<{ url: string }>
  constructWebhookEvent(
    rawBody: string,
    signature: string
  ): Promise<BillingEvent>
  handleWebhookEvent(event: BillingEvent): Promise<{ handled: boolean }>
  getEntitlements(input: {
    customerId?: BillingCustomerId
    orgId?: string
  }): Promise<BillingEntitlements>
}

export const BillingToken = new InjectionToken<BillingPort>("BillingPort")
