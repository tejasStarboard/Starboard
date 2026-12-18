import { entitlements, webhookEvents, type Db } from "@workspace/db"
import { and, eq } from "drizzle-orm"
import Stripe from "stripe"

import type {
  BillingCheckoutSession,
  BillingEntitlements,
  BillingEvent,
  BillingPort,
} from "../port"

export type StripeBillingOptions = {
  secretKey: string
  webhookSecret?: string
  db?: Db
}

const HANDLED_TYPES = new Set([
  "checkout.session.completed",
  "customer.subscription.created",
  "customer.subscription.updated",
  "customer.subscription.deleted",
])

export class StripeBillingAdapter implements BillingPort {
  readonly #stripe: Stripe
  readonly #webhookSecret: string | undefined
  readonly #db: Db | undefined

  constructor(private readonly options: StripeBillingOptions) {
    this.#stripe = new Stripe(options.secretKey)
    this.#webhookSecret = options.webhookSecret
    this.#db = options.db
  }

  async createCheckoutSession(input: {
    customerId: string
    priceId: string
    successUrl: string
    cancelUrl: string
  }): Promise<BillingCheckoutSession> {
    const session = await this.#stripe.checkout.sessions.create({
      mode: "subscription",
      customer: input.customerId,
      line_items: [{ price: input.priceId, quantity: 1 }],
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
    })
    if (!session.url) {
      throw new Error("Stripe checkout session missing url")
    }
    return { id: session.id, url: session.url }
  }

  async createCustomerPortalSession(input: {
    customerId: string
    returnUrl: string
  }): Promise<{ url: string }> {
    const session = await this.#stripe.billingPortal.sessions.create({
      customer: input.customerId,
      return_url: input.returnUrl,
    })
    return { url: session.url }
  }

  async constructWebhookEvent(
    rawBody: string,
    signature: string
  ): Promise<BillingEvent> {
    if (!this.#webhookSecret) {
      throw new Error("STRIPE_WEBHOOK_SECRET is required to verify webhooks")
    }
    const event = this.#stripe.webhooks.constructEvent(
      rawBody,
      signature,
      this.#webhookSecret
    )
    return { id: event.id, type: event.type, data: event.data }
  }

  async handleWebhookEvent(event: BillingEvent): Promise<{ handled: boolean }> {
    if (this.#db) {
      const [existing] = await this.#db
        .select({ id: webhookEvents.id })
        .from(webhookEvents)
        .where(eq(webhookEvents.id, event.id))
        .limit(1)
      if (existing) return { handled: true }
    }

    if (!HANDLED_TYPES.has(event.type)) {
      return { handled: false }
    }

    if (this.#db) {
      await this.#persistEntitlementFromEvent(event)
      await this.#db
        .insert(webhookEvents)
        .values({ id: event.id, type: event.type })
        .onConflictDoNothing()
    }

    return { handled: true }
  }

  async getEntitlements(input: {
    customerId?: string
    orgId?: string
  }): Promise<BillingEntitlements> {
    if (this.#db) {
      if (input.orgId) {
        const [row] = await this.#db
          .select()
          .from(entitlements)
          .where(eq(entitlements.orgId, input.orgId))
          .limit(1)
        if (row) return { plan: row.plan, seats: row.seats ?? undefined }
      }
      if (input.customerId) {
        const [row] = await this.#db
          .select()
          .from(entitlements)
          .where(and(eq(entitlements.customerId, input.customerId)))
          .limit(1)
        if (row) return { plan: row.plan, seats: row.seats ?? undefined }
      }
    }

    if (!input.customerId) {
      return { plan: "free", seats: 5 }
    }
    const subs = await this.#stripe.subscriptions.list({
      customer: input.customerId,
      status: "active",
      limit: 1,
    })
    const sub = subs.data[0]
    if (!sub) {
      return { plan: "free", seats: 5 }
    }
    const priceId = sub.items.data[0]?.price.id ?? "unknown"
    return { plan: priceId, seats: sub.items.data[0]?.quantity ?? 1 }
  }

  async #persistEntitlementFromEvent(event: BillingEvent): Promise<void> {
    if (!this.#db) return
    const data = event.data as {
      object?: {
        customer?: string
        id?: string
        metadata?: { orgId?: string }
        items?: { data?: Array<{ price?: { id?: string }; quantity?: number }> }
        status?: string
      }
    }
    const obj = data.object
    if (!obj) return

    const customerId =
      typeof obj.customer === "string" ? obj.customer : undefined
    if (!customerId) return

    if (event.type === "customer.subscription.deleted") {
      await this.#db
        .insert(entitlements)
        .values({
          customerId,
          stripeCustomerId: customerId,
          stripeSubscriptionId: obj.id,
          plan: "free",
          seats: 5,
          orgId: obj.metadata?.orgId,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: entitlements.stripeCustomerId,
          set: {
            plan: "free",
            seats: 5,
            updatedAt: new Date(),
          },
        })
      return
    }

    const priceId = obj.items?.data?.[0]?.price?.id ?? "unknown"
    const seats = obj.items?.data?.[0]?.quantity ?? 1
    await this.#db
      .insert(entitlements)
      .values({
        customerId,
        stripeCustomerId: customerId,
        stripeSubscriptionId: obj.id,
        plan: priceId,
        seats,
        orgId: obj.metadata?.orgId,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: entitlements.stripeCustomerId,
        set: {
          plan: priceId,
          seats,
          stripeSubscriptionId: obj.id,
          orgId: obj.metadata?.orgId,
          updatedAt: new Date(),
        },
      })
  }
}
