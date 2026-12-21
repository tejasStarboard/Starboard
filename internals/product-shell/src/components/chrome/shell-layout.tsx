import { Outlet } from "@tanstack/react-router"
import { SidebarProvider } from "@workspace/ui/components/sidebar"
import { TooltipProvider } from "@workspace/ui/components/tooltip"
import type { CSSProperties } from "react"

import { ActivityBar } from "./activity-bar"
import { MobileNav } from "./mobile-nav"
import { StatusBar } from "./status-bar"
import { TopBar } from "./top-bar"

export function ShellLayout() {
  return (
    <TooltipProvider>
      <SidebarProvider
        open={false}
        onOpenChange={() => {}}
        className="relative flex h-svh min-h-0 flex-col overflow-hidden bg-background text-foreground print:h-auto print:overflow-visible"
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
        <div className="print:hidden">
          <TopBar />
        </div>
        <div className="md:hidden print:hidden">
          <MobileNav />
        </div>
        <div className="flex min-h-0 flex-1 print:block">
          <div className="hidden md:block print:hidden">
            <ActivityBar />
          </div>
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden print:overflow-visible">
            <main
              id="main"
              className="relative flex min-h-0 flex-1 flex-col overflow-hidden print:overflow-visible"
            >
              <div className="flex h-full min-h-0 flex-1 flex-col print:h-auto">
                <Outlet />
              </div>
            </main>
            <div className="hidden md:block print:hidden">
              <StatusBar />
            </div>
          </div>
        </div>
      </SidebarProvider>
    </TooltipProvider>
  )
}
