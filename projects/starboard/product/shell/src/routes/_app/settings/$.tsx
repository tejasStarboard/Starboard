import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/settings/$")({
  component: SettingsRemoteSplatRoute,
})

function SettingsRemoteSplatRoute() {
  return <RemoteMount name="settings-mfe" basepath="/settings" />
}
