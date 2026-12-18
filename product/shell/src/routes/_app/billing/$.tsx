import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/billing/$")({
  component: BillingMfeRemoteSplatRoute,
})

function BillingMfeRemoteSplatRoute() {
  return <RemoteMount name="billing-mfe" basepath="/billing" />
}
