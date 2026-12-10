import type { ComponentProps } from "react"
import { Sidebar, SidebarContent } from "@workspace/ui/components/sidebar"

import { navMain, navSecondary } from "@/lib/settings-nav"

import { NavMain } from "./nav-main"
import { NavSecondary } from "./nav-secondary"

export function AppSidebar(props: ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="none" {...props}>
      <SidebarContent>
        <NavMain items={navMain} />
        <NavSecondary items={navSecondary} className="mt-auto" />
      </SidebarContent>
    </Sidebar>
  )
}
