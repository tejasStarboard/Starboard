import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/network/$")({
  component: NetworkMfeRemoteSplatRoute,
})

function NetworkMfeRemoteSplatRoute() {
  return <RemoteMount name="network-mfe" basepath="/network" />
}
