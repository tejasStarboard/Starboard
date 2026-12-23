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
import { Switch } from "@workspace/ui/components/switch"
import { useMemo, useState } from "react"

import { DataTable, type DataTableFeatures } from "@/components/data-table"
import {
  useAnnouncements,
  useDeleteAnnouncement,
  useMessagingBanner,
  usePublishAnnouncement,
  useSaveBanner,
  type Announcement,
  type MessagingBanner,
} from "@/hooks/use-admin-messaging"
import { announcementSchema, bannerSchema } from "@/lib/admin-schemas"

export const Route = createFileRoute("/_app/messaging")({
  component: MessagingPage,
})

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
  const bannerQuery = useMessagingBanner()
  const announcementsQuery = useAnnouncements()
  const remove = useDeleteAnnouncement()
  const items = announcementsQuery.data ?? []
  const [deleteId, setDeleteId] = useState<string | null>(null)
  const bannerDefaults = {
    message: bannerQuery.data?.message ?? "",
    enabled: Boolean(bannerQuery.data?.enabled),
  }

  useQueryErrorToast(bannerQuery.error)
  useQueryErrorToast(announcementsQuery.error)

  const columns = useMemo(() => createAnnouncementColumns(setDeleteId), [])

  const confirmDelete = () => {
    if (!deleteId) return
    const id = deleteId
    setDeleteId(null)
    void remove
      .mutateAsync(id)
      .then(() => toast.success("Announcement deleted"))
      .catch((err: unknown) =>
        toast.error(err instanceof Error ? err.message : "Delete failed")
      )
  }

  return (
    <div className="flex flex-col gap-8 p-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Messaging</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Site banner and announcements (console write path).
        </p>
      </div>

      <BannerForm
        key={`${bannerDefaults.message}:${String(bannerDefaults.enabled)}`}
        defaults={bannerDefaults}
      />

      <AnnouncementForm />

      <DataTable
        columns={columns}
        data={items}
        emptyMessage={
          announcementsQuery.isPending ? "Loading…" : "No announcements yet."
        }
      />

      <AlertDialog
        open={deleteId != null}
        onOpenChange={(open) => {
          if (!open) setDeleteId(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this announcement?</AlertDialogTitle>
            <AlertDialogDescription>
              This removes the announcement from the product. This cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={remove.isPending || deleteId == null}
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

function BannerForm({ defaults }: { defaults: MessagingBanner }) {
  const save = useSaveBanner()
  const form = useForm({
    defaultValues: defaults,
    validators: {
      onSubmit: bannerSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        await save.mutateAsync(value)
        toast.success("Banner saved")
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
            <Field orientation="horizontal">
              <Switch
                id="banner-enabled"
                checked={field.state.value}
                onCheckedChange={(enabled) => field.handleChange(enabled)}
              />
              <FieldLabel htmlFor="banner-enabled">Enabled</FieldLabel>
            </Field>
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

function AnnouncementForm() {
  const publish = usePublishAnnouncement()
  const form = useForm({
    defaultValues: { title: "", body: "" },
    validators: {
      onSubmit: announcementSchema,
    },
    onSubmit: async ({ value, formApi }) => {
      try {
        await publish.mutateAsync({ title: value.title, body: value.body })
        formApi.reset()
        toast.success("Announcement published")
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
