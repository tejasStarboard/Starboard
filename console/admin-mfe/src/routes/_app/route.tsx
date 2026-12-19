import { Outlet, createFileRoute } from "@tanstack/react-router"
import { SidebarInset, SidebarProvider } from "@workspace/ui/components/sidebar"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import type { CSSProperties } from "react"

import { AppSidebar } from "@/components/app-sidebar"
import { RemoteError, RemoteNotFound } from "@/components/route-states"
import { AdminOrgProvider } from "@/lib/admin-org"

export const Route = createFileRoute("/_app")({
  component: AdminLayout,
  notFoundComponent: RemoteNotFound,
  errorComponent: RemoteError,
})

function isEmbeddedInConsole() {
  const path = window.location.pathname
  return path === "/admin" || path.startsWith("/admin/")
}

function AdminLayout() {
  const embedded = isEmbeddedInConsole()
  const Frame = embedded ? "div" : SidebarInset

  return (
    <AdminOrgProvider>
      <TooltipProvider>
        <SidebarProvider
          className="relative h-full min-h-0! flex-1 overflow-hidden"
          style={
            {
              "--sidebar-width": "14rem",
            } as CSSProperties
          }
        >
          {embedded ? null : (
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:ring-2 focus:ring-ring"
            >
              Skip to content
            </a>
          )}
          <AppSidebar className="h-full border-r" />
          <Frame
            id={embedded ? undefined : "main"}
            className="relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden bg-background"
          >
            <div className="h-full min-h-0 flex-1 overflow-auto">
              <Outlet />
            </div>
          </Frame>
        </SidebarProvider>
      </TooltipProvider>
    </AdminOrgProvider>
  )
}
