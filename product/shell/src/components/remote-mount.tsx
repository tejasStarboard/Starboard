import { CircleNotchIcon, WarningCircleIcon } from "@phosphor-icons/react"
import type { AnyRoute } from "@tanstack/react-router"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { useEffect, useState } from "react"

import { loadRemoteRouteTree } from "@/lib/load-remote"
import type { RemoteName } from "@/remotes.manifest"

import { RemoteRouter } from "./remote-router"

function RemoteFallback({ name }: { name: string }) {
  return (
    <Empty className="h-full min-h-full flex-1 border border-border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CircleNotchIcon className="animate-spin" weight="bold" />
        </EmptyMedia>
        <EmptyTitle>Loading {name}</EmptyTitle>
        <EmptyDescription>
          Fetching this remote's route tree from the federation host. This
          usually only takes a moment.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

function RemoteError({ name, error }: { name: string; error: string }) {
  return (
    <Empty className="h-full min-h-full flex-1 border border-border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <WarningCircleIcon weight="bold" />
        </EmptyMedia>
        <EmptyTitle>Failed to load {name}</EmptyTitle>
        <EmptyDescription>{error}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

export function RemoteMount({
  name,
  basepath,
}: {
  name: RemoteName
  basepath: string
}) {
  const [routeTree, setRouteTree] = useState<AnyRoute | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    setRouteTree(null)
    setError(null)

    void loadRemoteRouteTree(name)
      .then((mod) => {
        if (!cancelled) setRouteTree(mod.routeTree as AnyRoute)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err))
        }
      })

    return () => {
      cancelled = true
    }
  }, [name])

  if (error) {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col">
        <RemoteError name={name} error={error} />
      </div>
    )
  }
  if (!routeTree) {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col">
        <RemoteFallback name={name} />
      </div>
    )
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      <RemoteRouter key={name} routeTree={routeTree} basepath={basepath} />
    </div>
  )
}
