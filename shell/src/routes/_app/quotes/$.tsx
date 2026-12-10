import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/quotes/$")({
  component: QuotesRemoteSplatRoute,
})

function QuotesRemoteSplatRoute() {
  return <RemoteMount name="quotes-mfe" basepath="/quotes" />
}
