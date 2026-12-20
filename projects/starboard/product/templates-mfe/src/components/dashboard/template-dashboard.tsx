import { FileTextIcon, PlusIcon } from "@phosphor-icons/react"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import type { DocumentPackKind } from "@workspace/documents"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { useState } from "react"

import {
  createSection,
  createTemplate,
  deleteSection,
  deleteTemplate,
  duplicateTemplate,
  getInstalledPack,
  listSections,
  listTemplates,
  markDefaultTemplate,
  updateTemplate,
} from "@/lib/templates-api"

export function TemplateDashboard() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [packKind, setPackKind] = useState<DocumentPackKind>("quote")
  const [name, setName] = useState("Freight proposal")
  const [sectionName, setSectionName] = useState("Charge lines")
  const [collectionKey, setCollectionKey] = useState("charge")
  const [renameId, setRenameId] = useState<string | null>(null)
  const [renameName, setRenameName] = useState("")

  const templatesQuery = useQuery({
    queryKey: ["templates", packKind],
    queryFn: () => listTemplates(packKind),
  })
  const sectionsQuery = useQuery({
    queryKey: ["sections", packKind],
    queryFn: () => listSections(packKind),
  })
  const packQuery = useQuery({
    queryKey: ["pack", packKind],
    queryFn: () => getInstalledPack(packKind),
  })
  useQueryErrorToast(templatesQuery.error)
  useQueryErrorToast(sectionsQuery.error)

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["templates"] })
    void queryClient.invalidateQueries({ queryKey: ["sections"] })
  }

  const create = useMutation({
    mutationFn: () =>
      createTemplate({ name: name.trim() || "Untitled", packKind }),
    onSuccess: (item) => {
      invalidate()
      void navigate({ to: "/$templateId", params: { templateId: item.id } })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const createLib = useMutation({
    mutationFn: () =>
      createSection({
        name: sectionName.trim() || "Untitled section",
        collectionKey,
        packKind,
      }),
    onSuccess: (item) => {
      invalidate()
      void navigate({
        to: "/sections/$sectionId",
        params: { sectionId: item.id },
      })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const rename = useMutation({
    mutationFn: () => {
      if (!renameId) throw new Error("Nothing to rename")
      return updateTemplate(renameId, { name: renameName.trim() || "Untitled" })
    },
    onSuccess: () => {
      setRenameId(null)
      invalidate()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const templates = templatesQuery.data ?? []
  const sections = sectionsQuery.data ?? []
  const collections = packQuery.data?.objects ?? []

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <RemoteTopBar
        icon={<FileTextIcon />}
        rootLabel="Templates"
        trailing={
          <>
            <Select
              value={packKind}
              onValueChange={(value) => {
                const next = value === "booking" ? "booking" : "quote"
                setPackKind(next)
                setName(
                  next === "booking"
                    ? "Freight confirmation"
                    : "Freight proposal"
                )
                setCollectionKey(next === "booking" ? "cargo" : "charge")
                setSectionName(
                  next === "booking" ? "Booking cargo" : "Charge lines"
                )
              }}
            >
              <SelectTrigger size="sm" className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="quote">Quotes</SelectItem>
                <SelectItem value="booking">Bookings</SelectItem>
              </SelectContent>
            </Select>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-8 w-48"
              aria-label="New template name"
            />
            <Button
              size="sm"
              onClick={() => create.mutate()}
              disabled={create.isPending}
            >
              <PlusIcon data-icon="inline-start" />
              Create
            </Button>
          </>
        }
      />

      <div className="grid min-h-0 flex-1 gap-4 overflow-auto p-4 lg:grid-cols-2">
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">Page templates</h2>
          {templates.map((item) => (
            <Card key={item.id} size="sm">
              <CardHeader>
                <CardTitle>
                  <Link
                    to="/$templateId"
                    params={{ templateId: item.id }}
                    className="truncate hover:underline"
                  >
                    {item.name}
                  </Link>
                </CardTitle>
                <CardDescription className="flex items-center gap-2">
                  <span>
                    {item.packKind} · {item.packId}
                  </span>
                  {item.isDefault ? (
                    <Badge variant="outline">Default</Badge>
                  ) : null}
                </CardDescription>
                <CardAction className="flex items-center gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setRenameId(item.id)
                      setRenameName(item.name)
                    }}
                  >
                    Rename
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      void duplicateTemplate(item.id).then(() => invalidate())
                    }
                  >
                    Duplicate
                  </Button>
                  {!item.isDefault ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        void markDefaultTemplate(item.id).then(() =>
                          invalidate()
                        )
                      }
                    >
                      Make default
                    </Button>
                  ) : null}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      void deleteTemplate(item.id).then(() => invalidate())
                    }
                  >
                    Delete
                  </Button>
                </CardAction>
              </CardHeader>
            </Card>
          ))}
        </section>

        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-medium">Section library</h2>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={sectionName}
              onChange={(event) => setSectionName(event.target.value)}
              className="h-8 w-40"
              aria-label="New section name"
            />
            <Select
              value={collectionKey}
              onValueChange={(value) => setCollectionKey(String(value))}
            >
              <SelectTrigger size="sm" className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {collections.map((object) => (
                  <SelectItem key={object.key} value={object.key}>
                    {object.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              size="sm"
              variant="outline"
              onClick={() => createLib.mutate()}
              disabled={createLib.isPending}
            >
              Add section
            </Button>
          </div>
          {sections.map((item) => (
            <Card key={item.id} size="sm">
              <CardHeader>
                <CardTitle>
                  <Link
                    to="/sections/$sectionId"
                    params={{ sectionId: item.id }}
                    className="truncate hover:underline"
                  >
                    {item.name}
                  </Link>
                </CardTitle>
                <CardDescription>
                  {item.collectionKey} · {item.packKind}
                </CardDescription>
                <CardAction>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      void deleteSection(item.id).then(() => invalidate())
                    }
                  >
                    Delete
                  </Button>
                </CardAction>
              </CardHeader>
            </Card>
          ))}
        </section>
      </div>

      <Dialog
        open={renameId !== null}
        onOpenChange={(open) => {
          if (!open) setRenameId(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename template</DialogTitle>
          </DialogHeader>
          <Field>
            <FieldLabel htmlFor="rename-template">Name</FieldLabel>
            <Input
              id="rename-template"
              value={renameName}
              onChange={(event) => setRenameName(event.target.value)}
            />
          </Field>
          <DialogFooter>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setRenameId(null)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={() => rename.mutate()}
              disabled={rename.isPending || !renameName.trim()}
            >
              Save name
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
