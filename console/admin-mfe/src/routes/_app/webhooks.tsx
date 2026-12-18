import { useForm } from "@tanstack/react-form"
import { createColumnHelper } from "@tanstack/react-table"
import { createFileRoute } from "@tanstack/react-router"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { useCallback, useEffect, useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import { adminFetch } from "@/lib/admin-api"
import { useAdminOrg } from "@/lib/admin-org"
import { webhookEndpointSchema } from "@/lib/admin-schemas"

export const Route = createFileRoute("/_app/webhooks")({
  component: WebhooksPage,
})

type Endpoint = {
  id: string
  orgId: string
  url: string
  secret: string
}

const columnHelper = createColumnHelper<DataTableFeatures, Endpoint>()

function createColumns(onDeliver: (endpoint: Endpoint) => void) {
  return columnHelper.columns([
    columnHelper.accessor("url", {
      header: "URL",
      cell: ({ row }) => (
        <span className="font-medium break-all">{row.original.url}</span>
      ),
    }),
    columnHelper.accessor("orgId", {
      header: "Org",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.orgId}
        </span>
      ),
    }),
    columnHelper.display({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onDeliver(row.original)}
          >
            Deliver
          </Button>
        </div>
      ),
    }),
  ])
}

function WebhooksPage() {
  const { orgId, org, loading: orgLoading } = useAdminOrg()
  const [items, setItems] = useState<Endpoint[]>([])
  const [delivering, setDelivering] = useState(false)

  const refresh = useCallback(async () => {
    if (!orgId) {
      setItems([])
      return
    }
    try {
      const data = await adminFetch<{ items: Endpoint[] }>(
        "/admin/webhooks/endpoints"
      )
      setItems((data.items ?? []).filter((e) => e.orgId === orgId))
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load webhooks"
      )
    }
  }, [orgId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const form = useForm({
    defaultValues: {
      url: "https://example.com/hooks",
      secret: "dev-secret-min-8",
    },
    validators: {
      onSubmit: webhookEndpointSchema,
    },
    onSubmit: async ({ value }) => {
      if (!orgId) {
        toast.error("Select an organization in the sidebar")
        return
      }
      try {
        await adminFetch("/admin/webhooks/endpoints", {
          method: "POST",
          body: JSON.stringify({
            orgId,
            url: value.url,
            secret: value.secret,
          }),
        })
        toast.success("Endpoint added")
        await refresh()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Create failed")
      }
    },
  })

  const testDeliver = useCallback(
    async (endpoint?: Endpoint) => {
      const values = endpoint
        ? { url: endpoint.url, secret: endpoint.secret }
        : form.state.values
      const parsed = webhookEndpointSchema.safeParse(values)
      if (!parsed.success) {
        toast.error(
          parsed.error.issues[0]?.message ?? "Enter a valid URL and secret"
        )
        return
      }
      setDelivering(true)
      try {
        const result = await adminFetch<{ id: string; status: string }>(
          "/admin/webhooks/deliver",
          {
            method: "POST",
            body: JSON.stringify({
              url: parsed.data.url,
              event: "admin.test",
              payload: { source: "console" },
              secret: parsed.data.secret,
              endpointId: endpoint?.id,
            }),
          }
        )
        toast.success(`Delivered ${result.id}: ${result.status}`)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Deliver failed")
      } finally {
        setDelivering(false)
      }
    },
    [form]
  )

  const columns = useMemo(
    () => createColumns((endpoint) => void testDeliver(endpoint)),
    [testDeliver]
  )

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Webhooks</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Endpoints for {org?.name ?? "the selected organization"}.
        </p>
      </div>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          void form.handleSubmit()
        }}
      >
        <form.Field name="url">
          {(field) => (
            <label className="flex min-w-[16rem] flex-1 flex-col gap-1.5 text-sm">
              URL
              <Input
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </label>
          )}
        </form.Field>
        <form.Field name="secret">
          {(field) => (
            <label className="flex min-w-[12rem] flex-col gap-1.5 text-sm">
              Secret
              <Input
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </label>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button
              type="submit"
              disabled={!orgId || orgLoading || isSubmitting}
            >
              Add endpoint
            </Button>
          )}
        </form.Subscribe>
        <Button
          type="button"
          variant="outline"
          disabled={delivering}
          onClick={() => void testDeliver()}
        >
          Test deliver
        </Button>
      </form>

      <DataTable
        columns={columns}
        data={items}
        emptyMessage={
          !orgLoading && !orgId
            ? "Select an organization in the sidebar."
            : "No endpoints yet."
        }
      />
    </div>
  )
}
