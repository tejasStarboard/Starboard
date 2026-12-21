import { FileTextIcon, RowsIcon } from "@phosphor-icons/react"
import { Link, useRouterState } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@workspace/ui/components/sidebar"
import { cn } from "@workspace/ui/lib/utils"
import type { CSSProperties, ReactNode } from "react"

const NAV = [
  { title: "Templates", to: "/", icon: FileTextIcon },
  { title: "Sections", to: "/sections", icon: RowsIcon },
] as const

export function TemplatesSidebar() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  return (
    <Sidebar collapsible="none" className="hidden h-full border-r md:flex">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Library</SidebarGroupLabel>
          <SidebarMenu>
            {NAV.map((item) => {
              const active =
                item.to === "/"
                  ? pathname === "/" || pathname === ""
                  : pathname === item.to || pathname.startsWith(`${item.to}/`)
              return (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    render={<Link to={item.to} />}
                    isActive={active}
                    tooltip={item.title}
                  >
                    <item.icon weight="duotone" />
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              )
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}

function TemplatesMobileNav() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  return (
    <div className="flex gap-1 border-b px-3 py-2 md:hidden">
      {NAV.map((item) => {
        const active =
          item.to === "/"
            ? pathname === "/" || pathname === ""
            : pathname === item.to || pathname.startsWith(`${item.to}/`)
        return (
          <Button
            key={item.title}
            size="sm"
            variant={active ? "default" : "outline"}
            className={cn("h-11 flex-1")}
            nativeButton={false}
            render={<Link to={item.to} />}
          >
            {item.title}
          </Button>
        )
      })}
    </div>
  )
}

export function TemplatesBrowseFrame({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider
      className="h-full min-h-0! flex-1 overflow-hidden"
      style={{ "--sidebar-width": "14rem" } as CSSProperties}
    >
      <TemplatesSidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <TemplatesMobileNav />
        {children}
      </div>
    </SidebarProvider>
  )
}
