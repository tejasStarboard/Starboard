import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/network/")({
  component: NetworkMfeRemoteRoute,
})

function NetworkMfeRemoteRoute() {
  return <RemoteMount name="network-mfe" basepath="/network" />
}
