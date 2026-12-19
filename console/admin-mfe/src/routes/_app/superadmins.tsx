import { useForm } from "@tanstack/react-form"
import { createColumnHelper } from "@tanstack/react-table"
import { createFileRoute } from "@tanstack/react-router"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { useMemo } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import {
  useGrantSuperadmin,
  useRevokeSuperadmin,
  useSuperadmins,
  type SuperadminRow,
} from "@/hooks/use-admin-superadmins"
import { superadminGrantSchema } from "@/lib/admin-schemas"

export const Route = createFileRoute("/_app/superadmins")({
  component: SuperadminsPage,
})

const columnHelper = createColumnHelper<DataTableFeatures, SuperadminRow>()

function createColumns(onRevoke: (row: SuperadminRow) => void) {
  return columnHelper.columns([
    columnHelper.accessor("email", {
      header: "Email",
      cell: ({ row }) => (
        <span className="font-medium text-foreground">
          {row.original.email}
        </span>
      ),
    }),
    columnHelper.accessor((row) => row.name ?? "", {
      id: "name",
      header: "Name",
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.original.name?.trim() || "—"}
        </span>
      ),
    }),
    columnHelper.display({
      id: "status",
      header: "Status",
      cell: () => <Badge variant="secondary">Superadmin</Badge>,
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
            onClick={() => onRevoke(row.original)}
          >
            Revoke
          </Button>
        </div>
      ),
    }),
  ])
}

function SuperadminsPage() {
  const query = useSuperadmins()
  const grant = useGrantSuperadmin()
  const revoke = useRevokeSuperadmin()
  const items = query.data ?? []

  useQueryErrorToast(query.error)

  const grantForm = useForm({
    defaultValues: { email: "" },
    validators: {
      onSubmit: superadminGrantSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        await grant.mutateAsync(value.email.trim())
        toast.success(`Granted superadmin to ${value.email.trim()}`)
        grantForm.reset()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Grant failed")
      }
    },
  })

  const columns = useMemo(
    () =>
      createColumns((row) => {
        void revoke
          .mutateAsync(row.id)
          .then(() => toast.success(`Revoked superadmin from ${row.email}`))
          .catch((err: unknown) =>
            toast.error(err instanceof Error ? err.message : "Revoke failed")
          )
      }),
    [revoke]
  )

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-lg font-semibold tracking-tight">Superadmins</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Platform console access for Better Auth users. Org roles stay
          separate.
        </p>
      </div>

      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          void grantForm.handleSubmit()
        }}
      >
        <grantForm.Field name="email">
          {(field) => (
            <div className="flex min-w-[16rem] flex-1 flex-col gap-1.5">
              <label
                htmlFor="grant-email"
                className="text-xs font-medium text-muted-foreground"
              >
                Grant by email
              </label>
              <Input
                id="grant-email"
                type="email"
                placeholder="dev@example.com"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
              />
              {field.state.meta.errors[0] ? (
                <p className="text-xs text-destructive">
                  {typeof field.state.meta.errors[0] === "string"
                    ? field.state.meta.errors[0]
                    : (field.state.meta.errors[0].message ??
                      JSON.stringify(field.state.meta.errors[0]))}
                </p>
              ) : null}
            </div>
          )}
        </grantForm.Field>
        <grantForm.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Granting…" : "Grant"}
            </Button>
          )}
        </grantForm.Subscribe>
      </form>

      <DataTable
        columns={columns}
        data={items}
        emptyMessage={
          query.isPending
            ? "Loading…"
            : "No superadmins yet. Grant an existing user."
        }
      />
    </div>
  )
}
