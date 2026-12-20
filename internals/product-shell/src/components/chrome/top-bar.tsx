import { useAuth } from "@workspace/auth/react"
import { useTopBarItems } from "@workspace/shell-kit"
import { Separator } from "@workspace/ui/components/separator"

import { SuperadminMenu } from "./superadmin-menu"

export function TopBar() {
  const { session, isPending } = useAuth()
  const items = useTopBarItems()

  if (isPending || !session?.isSuperAdmin) {
    return null
  }

  const start = items.filter((i) => i.placement === "start")
  const center = items.filter((i) => i.placement === "center")
  const end = items.filter((i) => i.placement === "end")

  return (
    <header className="flex h-10 shrink-0 flex-col bg-background">
      <div className="flex min-h-0 flex-1 items-center gap-2 px-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="truncate text-xs font-medium tracking-wide">
            {typeof document === "undefined"
              ? "shell"
              : document.title.trim() || "shell"}
          </span>
          <SuperadminMenu />
          {start.map((item) => {
            const Comp = item.render
            return <Comp key={item.id} />
          })}
        </div>
        <div className="flex items-center gap-2">
          {center.map((item) => {
            const Comp = item.render
            return <Comp key={item.id} />
          })}
        </div>
        <div className="flex flex-1 items-center justify-end gap-2">
          {end.map((item) => {
            const Comp = item.render
            return <Comp key={item.id} />
          })}
        </div>
      </div>
      <Separator />
    </header>
  )
}
