import { createFileRoute } from "@tanstack/react-router"

import { RemoteMount } from "@/components/remote-mount"

export const Route = createFileRoute("/_console/admin/")({
  component: AdminRemoteRoute,
})

function AdminRemoteRoute() {
  return <RemoteMount name="admin-mfe" basepath="/admin" />
}
