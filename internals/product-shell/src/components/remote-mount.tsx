import {
  ArrowCounterClockwiseIcon,
  CircleNotchIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react"
import type { AnyRoute } from "@tanstack/react-router"
import { remoteDisplayName } from "@/lib/remote-display-name"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { useEffect, useState } from "react"

import { loadRemoteRouteTree } from "@shell-host/load-remote"
import type { RemoteName } from "@shell-host/remotes.manifest"

import { RemoteRouter } from "./remote-router"

function RemoteFallback({ name }: { name: string }) {
  const label = remoteDisplayName(name)
  return (
    <Empty className="h-full min-h-full flex-1 border border-border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CircleNotchIcon className="animate-spin" weight="bold" />
        </EmptyMedia>
        <EmptyTitle>Loading {label}</EmptyTitle>
        <EmptyDescription>This usually only takes a moment.</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

function RemoteError({ name, onRetry }: { name: string; onRetry: () => void }) {
  const label = remoteDisplayName(name)
  return (
    <Empty className="h-full min-h-full flex-1 border border-border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <WarningCircleIcon weight="bold" />
        </EmptyMedia>
        <EmptyTitle>{label} isn't available</EmptyTitle>
        <EmptyDescription>
          This page couldn't be loaded. Try again in a moment.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button size="sm" onClick={onRetry}>
          <ArrowCounterClockwiseIcon data-icon="inline-start" />
          Try again
        </Button>
      </EmptyContent>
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
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setRouteTree(null)
    setError(false)

    void loadRemoteRouteTree(name)
      .then((mod) => {
        if (!cancelled) setRouteTree(mod.routeTree as AnyRoute)
      })
      .catch((err: unknown) => {
        console.error(`[shell] failed to load ${name}`, err)
        if (!cancelled) setError(true)
      })

    return () => {
      cancelled = true
    }
  }, [name, attempt])

  if (error) {
    return (
      <div className="flex h-full min-h-0 flex-1 flex-col">
        <RemoteError
          name={name}
          onRetry={() => {
            setAttempt((value) => value + 1)
          }}
        />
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
