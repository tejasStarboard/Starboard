import { Outlet, createFileRoute } from "@tanstack/react-router"
import { SidebarInset, SidebarProvider } from "@workspace/ui/components/sidebar"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import type { CSSProperties } from "react"

import { AppSidebar } from "@/components/app-sidebar"
import { RemoteError, RemoteNotFound } from "@/components/route-states"

export const Route = createFileRoute("/_app")({
  component: SettingsLayout,
  notFoundComponent: RemoteNotFound,
  errorComponent: RemoteError,
})

function SettingsLayout() {
  return (
    <TooltipProvider>
      <SidebarProvider
        className="h-full min-h-0! flex-1 overflow-hidden"
        style={
          {
            "--sidebar-width": "16rem",
          } as CSSProperties
        }
      >
        <AppSidebar className="h-full border-r" />
        <SidebarInset className="h-full min-h-0 overflow-hidden">
          <div className="h-full min-h-0 flex-1 overflow-auto">
            <Outlet />
          </div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  )
}
