import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/billing/")({
  component: BillingMfeRemoteRoute,
})

function BillingMfeRemoteRoute() {
  return <RemoteMount name="billing-mfe" basepath="/billing" />
}
