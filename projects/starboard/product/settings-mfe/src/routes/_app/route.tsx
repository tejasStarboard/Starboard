import { GearSixIcon } from "@phosphor-icons/react"
import {
  Link,
  Outlet,
  createFileRoute,
  useRouterState,
} from "@tanstack/react-router"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import { SidebarInset, SidebarProvider } from "@workspace/ui/components/sidebar"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import type { CSSProperties } from "react"

import { AppSidebar } from "@/components/app-sidebar"
import { RemoteError, RemoteNotFound } from "@/components/route-states"
import { SettingsMobileNav } from "@/components/settings-mobile-nav"
import { getSectionMeta, sectionFromPath } from "@/lib/settings-meta"

export const Route = createFileRoute("/_app")({
  component: SettingsLayout,
  notFoundComponent: RemoteNotFound,
  errorComponent: RemoteError,
})

function SettingsLayout() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const section = sectionFromPath(pathname)
  const current = section ? { label: getSectionMeta(section).title } : undefined

  return (
    <TooltipProvider>
      <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
        <RemoteTopBar
          icon={<GearSixIcon />}
          rootLabel="Settings"
          rootLink={<Link to="/profile" />}
          current={current}
        />
        <SettingsMobileNav />
        <SidebarProvider
          className="h-full min-h-0! flex-1 overflow-hidden"
          style={
            {
              "--sidebar-width": "16rem",
            } as CSSProperties
          }
        >
          <AppSidebar className="hidden h-full border-r md:flex" />
          <SidebarInset className="h-full min-h-0 overflow-hidden">
            <div className="h-full min-h-0 flex-1 overflow-auto">
              <Outlet />
            </div>
          </SidebarInset>
        </SidebarProvider>
      </div>
    </TooltipProvider>
  )
}
