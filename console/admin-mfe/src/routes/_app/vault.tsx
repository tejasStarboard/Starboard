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
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import {
  useDeleteVaultSecret,
  useRevealVaultSecret,
  useSetVaultSecret,
  useVaultPaths,
} from "@/hooks/use-admin-vault"
import { vaultPrefixSchema, vaultSetSchema } from "@/lib/admin-schemas"

export const Route = createFileRoute("/_app/vault")({
  component: VaultPage,
})

type VaultRow = { path: string }

const columnHelper = createColumnHelper<DataTableFeatures, VaultRow>()

function createColumns(handlers: {
  onReveal: (path: string) => void
  onRemove: (path: string) => void
}) {
  return columnHelper.columns([
    columnHelper.accessor("path", {
      header: "Path",
      cell: ({ row }) => (
        <span className="font-mono text-xs">{row.original.path}</span>
      ),
    }),
    columnHelper.display({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handlers.onReveal(row.original.path)}
          >
            Reveal
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => handlers.onRemove(row.original.path)}
          >
            Delete
          </Button>
        </div>
      ),
    }),
  ])
}

function VaultPage() {
  const [prefix, setPrefix] = useState("")
  const [revealed, setRevealed] = useState<string | null>(null)
  const [deletePath, setDeletePath] = useState<string | null>(null)
  const query = useVaultPaths(prefix)
  const setSecret = useSetVaultSecret(prefix)
  const deleteSecret = useDeleteVaultSecret(prefix)
  const revealSecret = useRevealVaultSecret()
  const paths = query.data ?? []

  useQueryErrorToast(query.error)

  const prefixForm = useForm({
    defaultValues: { prefix: "" },
    validators: {
      onSubmit: vaultPrefixSchema,
    },
    onSubmit: async ({ value }) => {
      setPrefix(value.prefix)
    },
  })

  const setForm = useForm({
    defaultValues: { path: "", value: "" },
    validators: {
      onSubmit: vaultSetSchema,
    },
    onSubmit: async ({ value, formApi }) => {
      try {
        await setSecret.mutateAsync({ path: value.path, value: value.value })
        formApi.setFieldValue("value", "")
        toast.success("Secret saved")
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Set failed")
      }
    },
  })

  const rows = useMemo(() => paths.map((path) => ({ path })), [paths])

  const columns = useMemo(
    () =>
      createColumns({
        onReveal: (path) => {
          setRevealed(null)
          void revealSecret
            .mutateAsync(path)
            .then((data) => {
              setRevealed(data.value)
              setForm.setFieldValue("path", path)
            })
            .catch((err: unknown) =>
              toast.error(err instanceof Error ? err.message : "Reveal failed")
            )
        },
        onRemove: setDeletePath,
      }),
    [revealSecret, setForm]
  )

  const confirmDelete = () => {
    if (!deletePath) return
    const path = deletePath
    setDeletePath(null)
    void deleteSecret
      .mutateAsync(path)
      .then(() => toast.success("Secret deleted"))
      .catch((err: unknown) =>
        toast.error(err instanceof Error ? err.message : "Delete failed")
      )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Vault</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          List / set / reveal / delete secret paths (superadmin only).
        </p>
      </div>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          void prefixForm.handleSubmit()
        }}
      >
        <prefixForm.Field name="prefix">
          {(field) => (
            <Field className="min-w-[12rem]">
              <FieldLabel htmlFor="vault-prefix">Prefix</FieldLabel>
              <Input
                id="vault-prefix"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </prefixForm.Field>
        <prefixForm.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" variant="outline" disabled={isSubmitting}>
              List
            </Button>
          )}
        </prefixForm.Subscribe>
      </form>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          void setForm.handleSubmit()
        }}
      >
        <setForm.Field name="path">
          {(field) => (
            <Field className="min-w-[12rem]">
              <FieldLabel htmlFor="vault-path">Path</FieldLabel>
              <Input
                id="vault-path"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </setForm.Field>
        <setForm.Field name="value">
          {(field) => (
            <Field className="min-w-[12rem] flex-1">
              <FieldLabel htmlFor="vault-value">Value</FieldLabel>
              <Input
                id="vault-value"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </Field>
          )}
        </setForm.Field>
        <setForm.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" disabled={isSubmitting}>
              Set
            </Button>
          )}
        </setForm.Subscribe>
      </form>
      {revealed !== null ? (
        <p className="rounded-md border border-border bg-muted/40 p-3 font-mono text-xs break-all">
          {revealed || "(empty)"}
        </p>
      ) : null}
      <DataTable
        columns={columns}
        data={rows}
        emptyMessage="No secrets match this prefix."
      />

      <AlertDialog
        open={deletePath != null}
        onOpenChange={(open) => {
          if (!open) setDeletePath(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this secret?</AlertDialogTitle>
            <AlertDialogDescription>
              {deletePath
                ? `This permanently removes ${deletePath} from the vault.`
                : "This permanently removes the selected path from the vault."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteSecret.isPending || deletePath == null}
              onClick={confirmDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
