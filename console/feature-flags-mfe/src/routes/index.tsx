import { PlusIcon, TrashIcon } from "@phosphor-icons/react"
import { useForm } from "@tanstack/react-form"
import { createColumnHelper } from "@tanstack/react-table"
import { createFileRoute } from "@tanstack/react-router"
import {
  getFlagOverride,
  useDeleteFlag,
  useDeleteFlagOverride,
  useFlags,
  useUpsertFlag,
  useUpsertFlagOverride,
  type FlagDefinition,
} from "@workspace/feature-flags/react"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { Switch } from "@workspace/ui/components/switch"
import { useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import { OrgCombobox } from "@/components/org-combobox"
import { flagCreateSchema, flagOverrideSchema } from "@/lib/flags-schemas"

export const Route = createFileRoute("/")({
  component: FeatureFlagsPage,
})

const columnHelper = createColumnHelper<DataTableFeatures, FlagDefinition>()

function createFlagColumns(handlers: {
  busyKey: string | null
  onToggle: (flag: FlagDefinition, enabled: boolean) => void
  onDelete: (key: string) => void
}) {
  return columnHelper.columns([
    columnHelper.accessor("key", {
      header: "Key",
      cell: ({ row }) => (
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <code className="text-sm">{row.original.key}</code>
            <Badge variant={row.original.enabled ? "default" : "secondary"}>
              {row.original.enabled ? "on" : "off"}
            </Badge>
          </div>
          {row.original.description ? (
            <p className="mt-1 text-xs text-muted-foreground">
              {row.original.description}
            </p>
          ) : null}
        </div>
      ),
    }),
    columnHelper.display({
      id: "enabled",
      header: "Enabled",
      cell: ({ row }) => (
        <Switch
          checked={row.original.enabled}
          disabled={handlers.busyKey === row.original.key}
          onCheckedChange={(checked) => {
            handlers.onToggle(row.original, checked)
          }}
        />
      ),
    }),
    columnHelper.display({
      id: "actions",
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex justify-end">
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            disabled={handlers.busyKey === row.original.key}
            onClick={() => handlers.onDelete(row.original.key)}
          >
            <TrashIcon />
            <span className="sr-only">Delete {row.original.key}</span>
          </Button>
        </div>
      ),
    }),
  ])
}

function FeatureFlagsPage() {
  const flagsQuery = useFlags()
  const upsert = useUpsertFlag()
  const remove = useDeleteFlag()
  const saveOverride = useUpsertFlagOverride()
  const clearOverride = useDeleteFlagOverride()
  const flags = flagsQuery.data ?? []
  const [busyKey, setBusyKey] = useState<string | null>(null)

  useQueryErrorToast(flagsQuery.error)

  const createForm = useForm({
    defaultValues: { key: "" },
    validators: {
      onSubmit: flagCreateSchema,
    },
    onSubmit: async ({ value, formApi }) => {
      const key = value.key
      setBusyKey(key)
      try {
        await upsert.mutateAsync({
          key,
          enabled: false,
          description: "",
        })
        formApi.reset()
        toast.success(`Created ${key}`)
      } catch (err) {
        toast.error(err instanceof Error ? err.message : String(err))
      } finally {
        setBusyKey(null)
      }
    },
  })

  const overrideForm = useForm({
    defaultValues: {
      orgId: "",
      key: "",
      enabled: true,
    },
    validators: {
      onSubmit: flagOverrideSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        await saveOverride.mutateAsync({
          key: value.key,
          orgId: value.orgId,
          enabled: value.enabled,
        })
        toast.success("Org override saved")
      } catch (err) {
        toast.error(err instanceof Error ? err.message : String(err))
      }
    },
  })

  const onToggle = async (flag: FlagDefinition, enabled: boolean) => {
    setBusyKey(flag.key)
    try {
      await upsert.mutateAsync({ ...flag, enabled })
      toast.success(enabled ? `Enabled ${flag.key}` : `Disabled ${flag.key}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err))
    } finally {
      setBusyKey(null)
    }
  }

  const onDelete = async (key: string) => {
    setBusyKey(key)
    try {
      await remove.mutateAsync(key)
      toast.success(`Deleted ${key}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err))
    } finally {
      setBusyKey(null)
    }
  }

  const validateOverrideIdentity = () => {
    const parsed = flagOverrideSchema.safeParse(overrideForm.state.values)
    if (!parsed.success) {
      toast.error(
        parsed.error.issues[0]?.message ?? "Select an organization and flag key"
      )
      return null
    }
    return parsed.data
  }

  const onLookupOverride = async () => {
    const data = validateOverrideIdentity()
    if (!data) return
    try {
      const override = await getFlagOverride(data.key, data.orgId)
      if (override) {
        overrideForm.setFieldValue("enabled", override.enabled)
        toast.info(`Override: ${override.enabled ? "on" : "off"}`)
      } else {
        toast.info("No override (uses global)")
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err))
    }
  }

  const onClearOverride = async () => {
    const data = validateOverrideIdentity()
    if (!data) return
    try {
      await clearOverride.mutateAsync({ key: data.key, orgId: data.orgId })
      toast.success("Org override cleared")
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err))
    }
  }

  const columns = useMemo(
    () =>
      createFlagColumns({
        busyKey,
        onToggle: (flag, enabled) => void onToggle(flag, enabled),
        onDelete: (key) => void onDelete(key),
      }),
    [busyKey]
  )

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-lg font-medium">Feature flags</h1>
        <p className="text-sm text-muted-foreground">
          Global definitions plus optional per-org overrides.
        </p>
      </div>

      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          void createForm.handleSubmit()
        }}
      >
        <createForm.Field name="key">
          {(field) => (
            <Field className="min-w-56 flex-1">
              <FieldLabel htmlFor="flag-key">New flag key</FieldLabel>
              <Input
                id="flag-key"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                placeholder="remote.crm-mfe.enabled"
                autoComplete="off"
              />
            </Field>
          )}
        </createForm.Field>
        <createForm.Subscribe
          selector={(state) => [state.values.key, state.isSubmitting] as const}
        >
          {([key, isSubmitting]) => (
            <Button
              type="submit"
              size="sm"
              disabled={!key.trim() || !!busyKey || isSubmitting}
            >
              <PlusIcon data-icon="inline-start" />
              Create
            </Button>
          )}
        </createForm.Subscribe>
      </form>

      <DataTable
        columns={columns}
        data={flags}
        emptyMessage={
          flagsQuery.isPending
            ? "Loading flags…"
            : "No flags yet. Create a key to start controlling surfaces."
        }
      />

      <section className="flex flex-col gap-3 border border-border p-4">
        <h2 className="text-sm font-semibold">Org override</h2>
        <p className="text-xs text-muted-foreground">
          When set, evaluation for that org uses the override instead of the
          global flag.
        </p>
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            void overrideForm.handleSubmit()
          }}
        >
          <div className="flex flex-wrap items-end gap-2">
            <overrideForm.Field name="orgId">
              {(field) => (
                <div className="min-w-48 flex-1">
                  <OrgCombobox
                    value={field.state.value}
                    onValueChange={(orgId) => field.handleChange(orgId)}
                    placeholder="Select organization…"
                  />
                </div>
              )}
            </overrideForm.Field>
            <overrideForm.Field name="key">
              {(field) => (
                <Input
                  className="min-w-48 flex-1"
                  placeholder="Flag key"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              )}
            </overrideForm.Field>
          </div>
          <overrideForm.Field name="enabled">
            {(field) => (
              <Field orientation="horizontal">
                <Switch
                  id="override-enabled"
                  checked={field.state.value}
                  onCheckedChange={(enabled) => field.handleChange(enabled)}
                />
                <FieldLabel htmlFor="override-enabled">
                  Override enabled
                </FieldLabel>
              </Field>
            )}
          </overrideForm.Field>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void onLookupOverride()}
            >
              Lookup
            </Button>
            <overrideForm.Subscribe selector={(state) => state.isSubmitting}>
              {(isSubmitting) => (
                <Button type="submit" size="sm" disabled={isSubmitting}>
                  Save override
                </Button>
              )}
            </overrideForm.Subscribe>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void onClearOverride()}
            >
              Clear
            </Button>
          </div>
        </form>
      </section>
    </div>
  )
}
