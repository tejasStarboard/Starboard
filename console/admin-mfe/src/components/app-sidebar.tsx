import type { ComponentProps } from "react"
import { Sidebar, SidebarContent } from "@workspace/ui/components/sidebar"

import { adminNav } from "@/lib/admin-nav"

import { NavMain } from "./nav-main"
import { OrgSwitcher } from "./org-switcher"

export function AppSidebar(props: ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="none" {...props}>
      <OrgSwitcher />
      <SidebarContent>
        <NavMain items={adminNav} />
      </SidebarContent>
    </Sidebar>
  )
}
