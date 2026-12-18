import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_console/feature-flags/")({
  component: FeatureFlagsRemoteRoute,
})

function FeatureFlagsRemoteRoute() {
  return <RemoteMount name="feature-flags-mfe" basepath="/feature-flags" />
}
