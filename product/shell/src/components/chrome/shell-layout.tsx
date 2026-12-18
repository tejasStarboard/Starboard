import { Outlet } from "@tanstack/react-router"
import { SidebarProvider } from "@workspace/ui/components/sidebar"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import type { CSSProperties } from "react"

import { ActivityBar } from "./activity-bar"
import { StatusBar } from "./status-bar"
import { TopBar } from "./top-bar"

export function ShellLayout() {
  return (
    <TooltipProvider>
      <SidebarProvider
        open={false}
        onOpenChange={() => {}}
        className="flex h-svh min-h-0 flex-col overflow-hidden bg-background text-foreground"
        style={
          {
            "--sidebar-width": "3rem",
            "--sidebar-width-icon": "3rem",
          } as CSSProperties
        }
      >
        <TopBar />
        <div className="flex min-h-0 flex-1">
          <ActivityBar />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
              <div className="flex h-full min-h-0 flex-1 flex-col">
                <Outlet />
              </div>
            </div>
            <StatusBar />
          </div>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  )
}
