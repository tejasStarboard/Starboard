import { useAuth } from "@workspace/auth/react"
import { Button } from "@workspace/ui/components/button"
import { Separator } from "@workspace/ui/components/separator"
import { useState } from "react"

export function ConsoleTopBar() {
  const { session, refresh } = useAuth()
  const [stopping, setStopping] = useState(false)

  async function stopImpersonation() {
    setStopping(true)
    try {
      await fetch("/api/v1/admin/impersonate/stop", {
        method: "POST",
        credentials: "include",
      })
      await refresh()
    } finally {
      setStopping(false)
    }
  }

  return (
    <header className="flex h-10 shrink-0 flex-col bg-background">
      <div className="flex min-h-0 flex-1 items-center gap-2 px-3">
        <span className="truncate text-xs font-medium tracking-wide">
          starboard console
        </span>
        {session?.user.email ? (
          <span className="truncate text-xs text-muted-foreground">
            {session.user.email}
          </span>
        ) : null}
        {session?.impersonating ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            disabled={stopping}
            onClick={() => void stopImpersonation()}
          >
            {stopping ? "Stopping…" : "Stop impersonation"}
          </Button>
        ) : null}
        <div className="flex-1" />
        <a
          href="http://localhost:5100/"
          className="text-xs text-muted-foreground underline-offset-4 hover:underline"
        >
          Product
        </a>
      </div>
      <Separator />
    </header>
  )
}
