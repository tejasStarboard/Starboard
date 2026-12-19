import { OrgBoundary } from "@workspace/auth/react"
import { createFileRoute } from "@tanstack/react-router"

import { ShellLayout } from "@/components/chrome/shell-layout"

export const Route = createFileRoute("/_app")({
  component: AppLayout,
})

function AppLayout() {
  return (
    <OrgBoundary>
      <ShellLayout />
    </OrgBoundary>
  )
}
