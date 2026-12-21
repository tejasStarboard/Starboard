import { FilesIcon, MagnifyingGlassIcon } from "@phosphor-icons/react"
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
  { title: "Contracts", to: "/", icon: FilesIcon },
  { title: "Search", to: "/search", icon: MagnifyingGlassIcon },
] as const

function isActive(pathname: string, to: string) {
  if (to === "/") {
    return (
      pathname === "/" || pathname === "" || !pathname.startsWith("/search")
    )
  }
  return pathname === to || pathname.startsWith(`${to}/`)
}

export function ContractSidebar() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  return (
    <Sidebar collapsible="none" className="hidden h-full border-r md:flex">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Contracts</SidebarGroupLabel>
          <SidebarMenu>
            {NAV.map((item) => (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  render={<Link to={item.to} />}
                  isActive={isActive(pathname, item.to)}
                  tooltip={item.title}
                >
                  <item.icon weight="duotone" />
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}

function ContractMobileNav() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  return (
    <div className="flex gap-1 border-b px-3 py-2 md:hidden">
      {NAV.map((item) => (
        <Button
          key={item.title}
          size="sm"
          variant={isActive(pathname, item.to) ? "default" : "outline"}
          className={cn("h-11 flex-1")}
          nativeButton={false}
          render={<Link to={item.to} />}
        >
          {item.title}
        </Button>
      ))}
    </div>
  )
}

export function ContractBrowseFrame({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider
      className="h-full min-h-0! flex-1 overflow-hidden"
      style={{ "--sidebar-width": "14rem" } as CSSProperties}
    >
      <ContractSidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <ContractMobileNav />
        {children}
      </div>
    </SidebarProvider>
  )
}
