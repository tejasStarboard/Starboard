import { createFileRoute } from "@tanstack/react-router"

import { SettingsPage } from "@/components/settings-page"
import { getSectionMeta } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app/operations")({
  component: OperationsSettingsPage,
})

function OperationsSettingsPage() {
  return <SettingsPage {...getSectionMeta("operations")} />
}
