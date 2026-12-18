import { createFileRoute } from "@tanstack/react-router"

import { ControlPanelLayout } from "@/components/chrome/control-panel-layout"
import { SuperAdminBoundary } from "@/components/superadmin-boundary"

export const Route = createFileRoute("/_console")({
  component: ConsoleLayout,
})

function ConsoleLayout() {
  return (
    <SuperAdminBoundary>
      <ControlPanelLayout />
    </SuperAdminBoundary>
  )
}
