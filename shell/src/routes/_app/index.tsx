import { createFileRoute, redirect } from "@tanstack/react-router"

import { getDefaultEntryRemote } from "@/remotes.manifest"

export const Route = createFileRoute("/_app/")({
  beforeLoad: () => {
    const entry = getDefaultEntryRemote()
    throw redirect({ to: entry.basepath })
  },
})
