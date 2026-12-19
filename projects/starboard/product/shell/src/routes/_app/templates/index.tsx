import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/templates/")({
  component: TemplatesMfeRemoteRoute,
})

function TemplatesMfeRemoteRoute() {
  return <RemoteMount name="templates-mfe" basepath="/templates" />
}
