import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/crm/$")({
  component: CrmMfeRemoteSplatRoute,
})

function CrmMfeRemoteSplatRoute() {
  return <RemoteMount name="crm-mfe" basepath="/crm" />
}
