import { createFileRoute } from "@tanstack/react-router"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { useCallback, useEffect, useState } from "react"

import { adminFetch } from "@/lib/admin-api"

export const Route = createFileRoute("/_app/health")({
  component: HealthPage,
})

function HealthPage() {
  const [data, setData] = useState<unknown>(null)

  const refresh = useCallback(async () => {
    try {
      setData(await adminFetch("/admin/health"))
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Health check failed")
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Health</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Gateway profile plus auth / feature-flags probes.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refresh()}
        >
          Refresh
        </Button>
      </div>
      <pre className="overflow-auto border border-border bg-muted/30 p-4 text-xs">
        {data ? JSON.stringify(data, null, 2) : "Loading…"}
      </pre>
    </div>
  )
}
