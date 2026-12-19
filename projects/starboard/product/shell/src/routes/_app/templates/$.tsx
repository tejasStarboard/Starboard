import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/templates/$")({
  component: TemplatesMfeRemoteSplatRoute,
})

function TemplatesMfeRemoteSplatRoute() {
  return <RemoteMount name="templates-mfe" basepath="/templates" />
}
