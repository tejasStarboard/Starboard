import { useForm } from "@tanstack/react-form"
import { createColumnHelper } from "@tanstack/react-table"
import { createFileRoute } from "@tanstack/react-router"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { useMemo } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import {
  useCreateWebhookEndpoint,
  useDeliverWebhook,
  useWebhookEndpoints,
  type WebhookEndpoint,
} from "@/hooks/use-admin-webhooks"
import { useAdminOrg } from "@/lib/admin-org"
import { webhookEndpointSchema } from "@/lib/admin-schemas"

export const Route = createFileRoute("/_app/webhooks")({
  component: WebhooksPage,
})

const columnHelper = createColumnHelper<DataTableFeatures, WebhookEndpoint>()

function createColumns(onDeliver: (endpoint: WebhookEndpoint) => void) {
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
  const query = useWebhookEndpoints(orgId)
  const create = useCreateWebhookEndpoint(orgId)
  const deliver = useDeliverWebhook()
  const items = query.data ?? []

  useQueryErrorToast(query.error)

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
        await create.mutateAsync({ url: value.url, secret: value.secret })
        toast.success("Endpoint added")
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Create failed")
      }
    },
  })

  const testDeliver = async (endpoint?: WebhookEndpoint) => {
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
    try {
      const result = await deliver.mutateAsync({
        url: parsed.data.url,
        secret: parsed.data.secret,
        endpointId: endpoint?.id,
      })
      toast.success(`Delivered ${result.id}: ${result.status}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Deliver failed")
    }
  }

  const columns = useMemo(
    () => createColumns((endpoint) => void testDeliver(endpoint)),
    [deliver, form]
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
            <Field className="min-w-[16rem] flex-1">
              <FieldLabel htmlFor="webhook-url">URL</FieldLabel>
              <Input
                id="webhook-url"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </form.Field>
        <form.Field name="secret">
          {(field) => (
            <Field className="min-w-[12rem]">
              <FieldLabel htmlFor="webhook-secret">Secret</FieldLabel>
              <Input
                id="webhook-secret"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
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
          disabled={deliver.isPending}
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
