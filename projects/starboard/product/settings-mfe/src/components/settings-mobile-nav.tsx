import { useNavigate, useRouterState } from "@tanstack/react-router"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { navMain, navSecondary } from "@/lib/settings-nav"
import { getSectionMeta, sectionFromPath } from "@/lib/settings-meta"

export function SettingsMobileNav() {
  const navigate = useNavigate()
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  })
  const section = sectionFromPath(pathname) || "profile"

  return (
    <div className="border-b px-3 py-2 md:hidden">
      <Select
        value={section}
        onValueChange={(value) => {
          if (!value) return
          void navigate({ to: `/${value}` })
        }}
      >
        <SelectTrigger className="h-11! w-full" aria-label="Settings section">
          <SelectValue>{getSectionMeta(section).title}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {navMain.map((group) => (
            <SelectGroup key={group.title}>
              <SelectLabel>{group.title}</SelectLabel>
              {group.items.map((item) => (
                <SelectItem key={item.url} value={item.url.replace(/^\//, "")}>
                  {item.title}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
          <SelectGroup>
            <SelectLabel>Resources</SelectLabel>
            {navSecondary.map((item) => (
              <SelectItem key={item.url} value={item.url.replace(/^\//, "")}>
                {item.title}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  )
}
