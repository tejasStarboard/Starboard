import { createFileRoute, redirect } from "@tanstack/react-router"

import { getDefaultEntryRemote } from "@shell-host/remotes.manifest"
import { shellHref } from "@/lib/shell-nav"

export const Route = createFileRoute("/_app/")({
  beforeLoad: () => {
    const entry = getDefaultEntryRemote()
    if (entry) {
      throw redirect({ to: shellHref(entry.basepath) })
    }
  },
  component: EmptyProductHome,
})

function EmptyProductHome() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center text-muted-foreground">
      <p className="text-sm font-medium text-foreground">
        No product remotes yet
      </p>
      <p className="max-w-sm text-sm">
        Run{" "}
        <code className="rounded bg-muted px-1 py-0.5">pnpm gen:remote</code> to
        add a microfrontend, or{" "}
        <code className="rounded bg-muted px-1 py-0.5">pnpm gen:reset</code>{" "}
        after forking to start clean.
      </p>
    </div>
  )
}
