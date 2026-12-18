import { useNavigate, useRouterState } from "@tanstack/react-router"
import { useActivityBarItems } from "@workspace/shell-kit"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"

export function ConsoleNav() {
  const items = useActivityBarItems()
  const navigate = useNavigate()
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  return (
    <Sidebar
      collapsible="none"
      className="w-(--sidebar-width-icon) shrink-0 border-r border-sidebar-border"
    >
      <SidebarContent className="items-center overflow-hidden py-2">
        <SidebarGroup className="p-0">
          <SidebarGroupContent>
            <SidebarMenu className="items-center gap-0">
              {items.map((item) => {
                const Icon = item.icon
                const active =
                  pathname === item.to || pathname.startsWith(`${item.to}/`)
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      type="button"
                      isActive={active}
                      tooltip={item.title}
                      className="size-9! justify-center p-0!"
                      onClick={() => {
                        void navigate({ to: item.to })
                      }}
                    >
                      <Icon className="size-5" weight="duotone" />
                      <span className="sr-only">{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  )
}
