import {
  AddressBookIcon,
  BriefcaseIcon,
  BuildingsIcon,
  ChatCircleIcon,
  HandshakeIcon,
  IdentificationBadgeIcon,
  MegaphoneIcon,
  TicketIcon,
} from "@phosphor-icons/react"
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
  { title: "Accounts", to: "/", icon: BuildingsIcon },
  { title: "Contacts", to: "/contacts", icon: AddressBookIcon },
  { title: "Leads", to: "/leads", icon: IdentificationBadgeIcon },
  { title: "Opportunities", to: "/opportunities", icon: HandshakeIcon },
  { title: "Activities", to: "/activities", icon: ChatCircleIcon },
  { title: "Cases", to: "/cases", icon: TicketIcon },
  { title: "Campaigns", to: "/campaigns", icon: MegaphoneIcon },
  { title: "Rate requests", to: "/rate-requests", icon: BriefcaseIcon },
] as const

function isActive(pathname: string, to: string) {
  if (to === "/") {
    return (
      pathname === "/" || pathname === "" || pathname.startsWith("/accounts/")
    )
  }
  return pathname === to || pathname.startsWith(`${to}/`)
}

export function CrmSidebar() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  return (
    <Sidebar collapsible="none" className="hidden h-full border-r md:flex">
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>CRM</SidebarGroupLabel>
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

function CrmMobileNav() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })

  return (
    <div className="flex gap-1 overflow-x-auto border-b px-3 py-2 md:hidden">
      {NAV.map((item) => (
        <Button
          key={item.title}
          size="sm"
          variant={isActive(pathname, item.to) ? "default" : "outline"}
          className={cn("h-11 shrink-0")}
          nativeButton={false}
          render={<Link to={item.to} />}
        >
          {item.title}
        </Button>
      ))}
    </div>
  )
}

export function CrmBrowseFrame({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider
      className="h-full min-h-0! flex-1 overflow-hidden"
      style={{ "--sidebar-width": "14rem" } as CSSProperties}
    >
      <CrmSidebar />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <CrmMobileNav />
        {children}
      </div>
    </SidebarProvider>
  )
}
