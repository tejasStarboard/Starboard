import { useForm } from "@tanstack/react-form"
import { createColumnHelper } from "@tanstack/react-table"
import { createFileRoute } from "@tanstack/react-router"
import { toast } from "@workspace/shell-kit"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { useCallback, useEffect, useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import { adminFetch } from "@/lib/admin-api"
import { useAdminOrg } from "@/lib/admin-org"
import { apiKeyCreateSchema } from "@/lib/admin-schemas"

export const Route = createFileRoute("/_app/api-keys")({
  component: ApiKeysPage,
})

type KeyRow = {
  id: string
  prefix: string
  tenantId: string
  name: string
  createdAt: string
  revokedAt: string | null
}

const columnHelper = createColumnHelper<DataTableFeatures, KeyRow>()

function createColumns(onRevoke: (id: string) => void) {
  return columnHelper.columns([
    columnHelper.accessor("name", {
      header: "Name",
      cell: ({ row }) => (
        <span className="font-medium">{row.original.name}</span>
      ),
    }),
    columnHelper.accessor("prefix", {
      header: "Prefix",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.prefix}…
        </span>
      ),
    }),
    columnHelper.accessor("tenantId", {
      header: "Tenant",
      cell: ({ row }) => (
        <span className="font-mono text-xs text-muted-foreground">
          {row.original.tenantId}
        </span>
      ),
    }),
    columnHelper.accessor("revokedAt", {
      header: "Status",
      cell: ({ row }) =>
        row.original.revokedAt ? (
          <Badge variant="secondary">Revoked</Badge>
        ) : (
          <Badge variant="default">Active</Badge>
        ),
    }),
    columnHelper.display({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) =>
        row.original.revokedAt ? null : (
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onRevoke(row.original.id)}
            >
              Revoke
            </Button>
          </div>
        ),
    }),
  ])
}

function ApiKeysPage() {
  const { orgId, org, loading: orgLoading } = useAdminOrg()
  const [items, setItems] = useState<KeyRow[]>([])
  const [createdKey, setCreatedKey] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    if (!orgId) {
      setItems([])
      return
    }
    setLoading(true)
    try {
      const data = await adminFetch<{ items: KeyRow[] }>(
        `/admin/api-keys?tenantId=${encodeURIComponent(orgId)}`
      )
      setItems(data.items ?? [])
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load API keys"
      )
    } finally {
      setLoading(false)
    }
  }, [orgId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const form = useForm({
    defaultValues: { name: "default" },
    validators: {
      onSubmit: apiKeyCreateSchema,
    },
    onSubmit: async ({ value }) => {
      if (!orgId) {
        toast.error("Select an organization in the sidebar")
        return
      }
      setCreatedKey(null)
      try {
        const created = await adminFetch<KeyRow & { key: string }>(
          "/admin/api-keys",
          {
            method: "POST",
            body: JSON.stringify({ tenantId: orgId, name: value.name }),
          }
        )
        setCreatedKey(created.key)
        toast.success("API key created — copy it now")
        await refresh()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Create failed")
      }
    },
  })

  const revoke = useCallback(
    async (id: string) => {
      try {
        await adminFetch(`/admin/api-keys/${id}`, { method: "DELETE" })
        toast.success("API key revoked")
        await refresh()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Revoke failed")
      }
    },
    [refresh]
  )

  const columns = useMemo(
    () => createColumns((id) => void revoke(id)),
    [revoke]
  )

  const emptyMessage = !orgId
    ? "Select an organization in the sidebar."
    : orgLoading || loading
      ? "Loading…"
      : "No API keys yet."

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">API keys</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Keys for {org?.name ?? "the selected organization"}. Plaintext shown
          once on create.
        </p>
      </div>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          void form.handleSubmit()
        }}
      >
        <form.Field name="name">
          {(field) => (
            <label className="flex min-w-[10rem] flex-col gap-1.5 text-sm">
              Name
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
              Create
            </Button>
          )}
        </form.Subscribe>
        <Button type="button" variant="outline" onClick={() => void refresh()}>
          Refresh
        </Button>
      </form>

      {createdKey ? (
        <p className="rounded-md border border-border bg-muted/40 p-3 font-mono text-xs break-all">
          New key (copy now): {createdKey}
        </p>
      ) : null}

      <DataTable columns={columns} data={items} emptyMessage={emptyMessage} />
    </div>
  )
}
