import { FileTextIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import { Skeleton } from "@workspace/ui/components/skeleton"

export function EditorLoading({
  rootTo,
  showPalette = true,
}: {
  rootTo: "/" | "/sections"
  showPalette?: boolean
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <RemoteTopBar
        icon={<FileTextIcon />}
        rootLabel="Templates"
        rootLink={<Link to={rootTo} />}
        current={{ label: "Loading…" }}
      />
      <div className="flex flex-1 gap-3 p-4">
        {showPalette ? <Skeleton className="h-full w-60" /> : null}
        <Skeleton className="h-full flex-1" />
        {showPalette ? <Skeleton className="h-full w-72" /> : null}
      </div>
    </div>
  )
}
