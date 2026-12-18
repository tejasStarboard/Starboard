import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_app/settings/")({
  component: SettingsRemoteRoute,
})

function SettingsRemoteRoute() {
  return <RemoteMount name="settings-mfe" basepath="/settings" />
}
