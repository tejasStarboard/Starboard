import { defineAuditedEvent } from "@workspace/audit"

export const AuditBillingCheckout = defineAuditedEvent({
  action: "billing.createCheckoutSession",
  resource: "billing",
})

export const AuditBillingPortal = defineAuditedEvent({
  action: "billing.createCustomerPortalSession",
  resource: "billing",
})
