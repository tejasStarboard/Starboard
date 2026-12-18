import { Outlet } from "@tanstack/react-router"
import { SidebarProvider } from "@workspace/ui/components/sidebar"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import type { CSSProperties } from "react"

import { ConsoleNav } from "./console-nav"
import { ConsoleTopBar } from "./console-top-bar"

export function ControlPanelLayout() {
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
        <ConsoleTopBar />
        <div className="flex min-h-0 flex-1">
          <ConsoleNav />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <Outlet />
          </div>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  )
}
