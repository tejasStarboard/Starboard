import { createFileRoute } from "@tanstack/react-router"
import { useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"

import { useAdminHealth } from "@/hooks/use-admin-health"

export const Route = createFileRoute("/_app/health")({
  component: HealthPage,
})

function HealthPage() {
  const query = useAdminHealth()
  useQueryErrorToast(query.error)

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
          onClick={() => void query.refetch()}
        >
          Refresh
        </Button>
      </div>
      <pre className="overflow-auto border border-border bg-muted/30 p-4 text-xs">
        {query.data ? JSON.stringify(query.data, null, 2) : "Loading…"}
      </pre>
    </div>
  )
}
