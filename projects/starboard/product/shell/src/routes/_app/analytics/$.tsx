import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/analytics/$")({
  component: AnalyticsMfeRemoteSplatRoute,
})

function AnalyticsMfeRemoteSplatRoute() {
  return <RemoteMount name="analytics-mfe" basepath="/analytics" />
}
