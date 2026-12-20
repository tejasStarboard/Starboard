import { useNavigate, useRouterState } from "@tanstack/react-router"
import { useAuth } from "@workspace/auth/react"
import { useActivityBarItems } from "@workspace/shell-kit"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"

import { shellHref } from "@/lib/shell-nav"

import { NavUser, NavUserGuest } from "./nav-user"
import { SidebarHeader } from "./sidebar-header"

export function ActivityBar() {
  const items = useActivityBarItems()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const { session, isPending } = useAuth()

  const primary = items.filter((item) => item.placement !== "secondary")
  const secondary = items.filter((item) => item.placement === "secondary")

  const user = session?.user
    ? {
        name:
          session.user.name?.trim() ||
          session.user.email.split("@")[0] ||
          "User",
        email: session.user.email,
      }
    : null

  return (
    <Sidebar
      collapsible="none"
      className="w-(--sidebar-width-icon) shrink-0 border-r border-sidebar-border"
    >
      <SidebarHeader />
      <SidebarContent className="items-center overflow-y-auto py-2">
        <SidebarGroup className="p-0">
          <SidebarGroupContent>
            <SidebarMenu className="items-center gap-0">
              {primary.map((item) => {
                const Icon = item.icon
                const active =
                  pathname === item.to || pathname.startsWith(`${item.to}/`)
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      type="button"
                      isActive={active}
                      tooltip={item.title}
                      aria-label={item.title}
                      className="size-9! justify-center p-0!"
                      onClick={() => {
                        void navigate({ to: shellHref(item.to) })
                      }}
                    >
                      <Icon className="size-5" weight="duotone" />
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="items-center gap-1 p-0 pb-2">
        <SidebarGroup className="p-0">
          <SidebarGroupContent>
            <SidebarMenu className="items-center gap-1">
              {secondary.map((item) => {
                const Icon = item.icon
                const active =
                  pathname === item.to || pathname.startsWith(`${item.to}/`)
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      type="button"
                      isActive={active}
                      tooltip={item.title}
                      aria-label={item.title}
                      className="size-9! justify-center p-0!"
                      onClick={() => {
                        void navigate({ to: shellHref(item.to) })
                      }}
                    >
                      <Icon className="size-5" weight="duotone" />
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
              {!isPending ? (
                user ? (
                  <NavUser user={user} />
                ) : (
                  <NavUserGuest />
                )
              ) : null}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarFooter>
    </Sidebar>
  )
}
