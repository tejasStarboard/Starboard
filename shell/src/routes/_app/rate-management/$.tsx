import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/rate-management/$")({
  component: RateManagementRemoteSplatRoute,
})

function RateManagementRemoteSplatRoute() {
  return <RemoteMount name="rate-management-mfe" basepath="/rate-management" />
}
