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
        className="relative flex h-svh min-h-0 flex-col overflow-hidden bg-background text-foreground"
        style={
          {
            "--sidebar-width": "3rem",
            "--sidebar-width-icon": "3rem",
          } as CSSProperties
        }
      >
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:bg-background focus:px-3 focus:py-2 focus:text-sm focus:ring-2 focus:ring-ring"
        >
          Skip to content
        </a>
        <ConsoleTopBar />
        <div className="flex min-h-0 flex-1">
          <ConsoleNav />
          <main
            id="main"
            className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden"
          >
            <Outlet />
          </main>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  )
}
