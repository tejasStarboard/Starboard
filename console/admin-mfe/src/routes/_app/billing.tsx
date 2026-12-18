import { createFileRoute } from "@tanstack/react-router"
import { toast } from "@workspace/shell-kit"
import { useCallback, useEffect, useState } from "react"

import { adminFetch } from "@/lib/admin-api"
import { useAdminOrg } from "@/lib/admin-org"

export const Route = createFileRoute("/_app/billing")({
  component: BillingPage,
})

function BillingPage() {
  const { orgId, org, loading: orgLoading } = useAdminOrg()
  const [result, setResult] = useState<{ plan: string; seats?: number } | null>(
    null
  )
  const [loading, setLoading] = useState(false)

  const lookup = useCallback(async () => {
    setResult(null)
    if (!orgId) return
    setLoading(true)
    try {
      const data = await adminFetch<{ plan: string; seats?: number }>(
        `/admin/billing/entitlements?orgId=${encodeURIComponent(orgId)}`
      )
      setResult(data)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Lookup failed")
    } finally {
      setLoading(false)
    }
  }, [orgId])

  useEffect(() => {
    void lookup()
  }, [lookup])

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Billing</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Entitlements for {org?.name ?? "the selected organization"}.
        </p>
      </div>

      {orgLoading || loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : null}
      {!orgLoading && !orgId ? (
        <p className="text-sm text-muted-foreground">
          Select an organization in the sidebar.
        </p>
      ) : null}
      {result ? (
        <div className="border border-border p-4 text-sm">
          <div>
            Plan: <span className="font-medium">{result.plan}</span>
          </div>
          <div className="text-muted-foreground">
            Seats: {result.seats ?? "—"}
          </div>
        </div>
      ) : null}
    </div>
  )
}
