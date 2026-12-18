import { useForm } from "@tanstack/react-form"
import { createColumnHelper } from "@tanstack/react-table"
import { createFileRoute } from "@tanstack/react-router"
import { toast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import { Switch } from "@workspace/ui/components/switch"
import { useCallback, useEffect, useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import { adminFetch } from "@/lib/admin-api"
import { announcementSchema, bannerSchema } from "@/lib/admin-schemas"

export const Route = createFileRoute("/_app/messaging")({
  component: MessagingPage,
})

type Banner = { message: string; enabled: boolean }
type Announcement = {
  id: string
  title: string
  body: string
  publishedAt: string | null
}

const columnHelper = createColumnHelper<DataTableFeatures, Announcement>()

function createAnnouncementColumns(onRemove: (id: string) => void) {
  return columnHelper.columns([
    columnHelper.accessor("title", {
      header: "Title",
      cell: ({ row }) => (
        <span className="font-medium">{row.original.title}</span>
      ),
    }),
    columnHelper.accessor("body", {
      header: "Body",
      cell: ({ row }) => (
        <span className="text-muted-foreground">{row.original.body}</span>
      ),
    }),
    columnHelper.accessor("publishedAt", {
      header: "Published",
      cell: ({ row }) => (
        <span className="whitespace-nowrap text-muted-foreground">
          {row.original.publishedAt ?? "—"}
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
            onClick={() => onRemove(row.original.id)}
          >
            Delete
          </Button>
        </div>
      ),
    }),
  ])
}

function MessagingPage() {
  const [bannerDefaults, setBannerDefaults] = useState<Banner>({
    message: "",
    enabled: false,
  })
  const [bannerKey, setBannerKey] = useState(0)
  const [items, setItems] = useState<Announcement[]>([])

  const refresh = useCallback(async () => {
    try {
      const [b, a] = await Promise.all([
        adminFetch<Banner>("/admin/messaging/banner"),
        adminFetch<{ items: Announcement[] }>("/admin/messaging/announcements"),
      ])
      setBannerDefaults({
        message: b.message ?? "",
        enabled: Boolean(b.enabled),
      })
      setBannerKey((k) => k + 1)
      setItems(a.items ?? [])
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to load messaging"
      )
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const remove = useCallback(
    async (id: string) => {
      try {
        await adminFetch(`/admin/messaging/announcements/${id}`, {
          method: "DELETE",
        })
        toast.success("Announcement deleted")
        await refresh()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Delete failed")
      }
    },
    [refresh]
  )

  const columns = useMemo(
    () => createAnnouncementColumns((id) => void remove(id)),
    [remove]
  )

  return (
    <div className="flex flex-col gap-8 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Messaging</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Site banner and announcements (console write path).
        </p>
      </div>

      <BannerForm
        key={bannerKey}
        defaults={bannerDefaults}
        onSaved={() => void refresh()}
      />

      <AnnouncementForm onPublished={() => void refresh()} />

      <DataTable
        columns={columns}
        data={items}
        emptyMessage="No announcements yet."
      />
    </div>
  )
}

function BannerForm({
  defaults,
  onSaved,
}: {
  defaults: Banner
  onSaved: () => void
}) {
  const form = useForm({
    defaultValues: defaults,
    validators: {
      onSubmit: bannerSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        await adminFetch("/admin/messaging/banner", {
          method: "PUT",
          body: JSON.stringify(value),
        })
        toast.success("Banner saved")
        onSaved()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Banner save failed")
      }
    },
  })

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">Banner</h2>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          void form.handleSubmit()
        }}
      >
        <form.Field name="message">
          {(field) => (
            <Input
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              placeholder="Banner message"
            />
          )}
        </form.Field>
        <form.Field name="enabled">
          {(field) => (
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={field.state.value}
                onCheckedChange={(enabled) => field.handleChange(enabled)}
              />
              Enabled
            </label>
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" className="w-fit" disabled={isSubmitting}>
              Save banner
            </Button>
          )}
        </form.Subscribe>
      </form>
    </section>
  )
}

function AnnouncementForm({ onPublished }: { onPublished: () => void }) {
  const form = useForm({
    defaultValues: { title: "", body: "" },
    validators: {
      onSubmit: announcementSchema,
    },
    onSubmit: async ({ value, formApi }) => {
      try {
        await adminFetch("/admin/messaging/announcements", {
          method: "POST",
          body: JSON.stringify({
            title: value.title,
            body: value.body,
            publishedAt: new Date().toISOString(),
          }),
        })
        formApi.reset()
        toast.success("Announcement published")
        onPublished()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Publish failed")
      }
    },
  })

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold">Announcements</h2>
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          void form.handleSubmit()
        }}
      >
        <form.Field name="title">
          {(field) => (
            <Input
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              placeholder="Title"
            />
          )}
        </form.Field>
        <form.Field name="body">
          {(field) => (
            <Input
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
              placeholder="Body"
            />
          )}
        </form.Field>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type="submit" className="w-fit" disabled={isSubmitting}>
              Publish
            </Button>
          )}
        </form.Subscribe>
      </form>
    </section>
  )
}
