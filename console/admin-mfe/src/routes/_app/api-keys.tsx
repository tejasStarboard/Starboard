import { useForm } from "@tanstack/react-form"
import { createColumnHelper } from "@tanstack/react-table"
import { createFileRoute } from "@tanstack/react-router"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import {
  useAdminApiKeys,
  useCreateApiKey,
  useRevokeApiKey,
  type ApiKeyRow,
} from "@/hooks/use-admin-api-keys"
import { useAdminOrg } from "@/lib/admin-org"
import { apiKeyCreateSchema } from "@/lib/admin-schemas"

export const Route = createFileRoute("/_app/api-keys")({
  component: ApiKeysPage,
})

const columnHelper = createColumnHelper<DataTableFeatures, ApiKeyRow>()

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
  const query = useAdminApiKeys(orgId)
  const create = useCreateApiKey(orgId)
  const revokeMutation = useRevokeApiKey(orgId)
  const items = query.data ?? []
  const [createdKey, setCreatedKey] = useState<string | null>(null)
  const [revokeId, setRevokeId] = useState<string | null>(null)

  useQueryErrorToast(query.error)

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
        const created = await create.mutateAsync(value.name)
        setCreatedKey(created.key)
        toast.success("API key created — copy it now")
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Create failed")
      }
    },
  })

  const columns = useMemo(() => createColumns(setRevokeId), [])

  const confirmRevoke = () => {
    if (!revokeId) return
    const id = revokeId
    setRevokeId(null)
    void revokeMutation
      .mutateAsync(id)
      .then(() => toast.success("API key revoked"))
      .catch((err: unknown) =>
        toast.error(err instanceof Error ? err.message : "Revoke failed")
      )
  }

  const emptyMessage = !orgId
    ? "Select an organization in the sidebar."
    : orgLoading || query.isPending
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
            <Field className="min-w-[10rem]">
              <FieldLabel htmlFor="api-key-name">Name</FieldLabel>
              <Input
                id="api-key-name"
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
              Create
            </Button>
          )}
        </form.Subscribe>
        <Button
          type="button"
          variant="outline"
          onClick={() => void query.refetch()}
        >
          Refresh
        </Button>
      </form>

      {createdKey ? (
        <p className="rounded-md border border-border bg-muted/40 p-3 font-mono text-xs break-all">
          New key (copy now): {createdKey}
        </p>
      ) : null}

      <DataTable columns={columns} data={items} emptyMessage={emptyMessage} />

      <AlertDialog
        open={revokeId != null}
        onOpenChange={(open) => {
          if (!open) setRevokeId(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Revoke this API key?</AlertDialogTitle>
            <AlertDialogDescription>
              Clients using this key will stop authenticating immediately. This
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={revokeMutation.isPending || revokeId == null}
              onClick={confirmRevoke}
            >
              Revoke
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
