import { useForm } from "@tanstack/react-form"
import { createColumnHelper } from "@tanstack/react-table"
import { createFileRoute } from "@tanstack/react-router"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { useCallback, useEffect, useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import { adminFetch } from "@/lib/admin-api"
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
  const [paths, setPaths] = useState<string[]>([])
  const [revealed, setRevealed] = useState<string | null>(null)

  const listSecrets = useCallback(async (prefix: string) => {
    try {
      const q = prefix.trim()
        ? `?prefix=${encodeURIComponent(prefix.trim())}`
        : ""
      const data = await adminFetch<{ paths: string[] }>(`/admin/vault${q}`)
      setPaths(data.paths ?? [])
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to list vault")
    }
  }, [])

  const prefixForm = useForm({
    defaultValues: { prefix: "" },
    validators: {
      onSubmit: vaultPrefixSchema,
    },
    onSubmit: async ({ value }) => {
      await listSecrets(value.prefix)
    },
  })

  const setForm = useForm({
    defaultValues: { path: "", value: "" },
    validators: {
      onSubmit: vaultSetSchema,
    },
    onSubmit: async ({ value, formApi }) => {
      try {
        await adminFetch("/admin/vault", {
          method: "PUT",
          body: JSON.stringify({ path: value.path, value: value.value }),
        })
        formApi.setFieldValue("value", "")
        toast.success("Secret saved")
        await listSecrets(prefixForm.state.values.prefix)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Set failed")
      }
    },
  })

  useEffect(() => {
    void listSecrets("")
  }, [listSecrets])

  const reveal = useCallback(
    async (p: string) => {
      setRevealed(null)
      try {
        const data = await adminFetch<{ path: string; value: string | null }>(
          `/admin/vault/value?path=${encodeURIComponent(p)}`
        )
        setRevealed(data.value)
        setForm.setFieldValue("path", p)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Reveal failed")
      }
    },
    [setForm]
  )

  const remove = useCallback(
    async (p: string) => {
      try {
        await adminFetch(`/admin/vault?path=${encodeURIComponent(p)}`, {
          method: "DELETE",
        })
        toast.success("Secret deleted")
        await listSecrets(prefixForm.state.values.prefix)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Delete failed")
      }
    },
    [listSecrets, prefixForm]
  )

  const rows = useMemo(() => paths.map((path) => ({ path })), [paths])

  const columns = useMemo(
    () =>
      createColumns({
        onReveal: (path) => void reveal(path),
        onRemove: (path) => void remove(path),
      }),
    [reveal, remove]
  )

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
            <label className="flex min-w-[12rem] flex-col gap-1.5 text-sm">
              Prefix
              <Input
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </label>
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
            <label className="flex min-w-[12rem] flex-col gap-1.5 text-sm">
              Path
              <Input
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </label>
          )}
        </setForm.Field>
        <setForm.Field name="value">
          {(field) => (
            <label className="flex min-w-[12rem] flex-1 flex-col gap-1.5 text-sm">
              Value
              <Input
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </label>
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
    </div>
  )
}
