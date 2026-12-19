import { createFileRoute } from "@tanstack/react-router"
import { useQueryErrorToast } from "@workspace/shell-kit"

import { useBillingEntitlements } from "@/hooks/use-admin-billing"
import { useAdminOrg } from "@/lib/admin-org"

export const Route = createFileRoute("/_app/billing")({
  component: BillingPage,
})

function BillingPage() {
  const { orgId, org, loading: orgLoading } = useAdminOrg()
  const query = useBillingEntitlements(orgId)
  const result = query.data ?? null

  useQueryErrorToast(query.error)

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Billing</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Entitlements for {org?.name ?? "the selected organization"}.
        </p>
      </div>

      {orgLoading || (Boolean(orgId) && query.isLoading) ? (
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
