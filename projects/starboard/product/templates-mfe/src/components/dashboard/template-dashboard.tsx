import { FileTextIcon, PlusIcon } from "@phosphor-icons/react"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useNavigate } from "@tanstack/react-router"
import { useQueryErrorToast } from "@workspace/shell-kit"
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
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { toast } from "@workspace/shell-kit"
import { useState } from "react"

import {
  createTemplate,
  deleteTemplate,
  duplicateTemplate,
  listTemplates,
  markDefaultTemplate,
  updateTemplate,
} from "@/lib/templates-api"

export function TemplateDashboard() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [name, setName] = useState("Freight proposal")
  const [renameId, setRenameId] = useState<string | null>(null)
  const [renameName, setRenameName] = useState("")
  const query = useQuery({
    queryKey: ["templates"],
    queryFn: () => listTemplates(),
  })
  useQueryErrorToast(query.error)

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["templates"] })

  const create = useMutation({
    mutationFn: () => createTemplate({ name: name.trim() || "Untitled" }),
    onSuccess: (item) => {
      void invalidate()
      void navigate({ to: "/$templateId", params: { templateId: item.id } })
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
      void invalidate()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const items = query.data ?? []

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <RemoteTopBar
        icon={<FileTextIcon />}
        rootLabel="Templates"
        trailing={
          <>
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

      {items.length === 0 && !query.isPending ? (
        <div className="flex flex-1 items-center justify-center p-6">
          <Empty className="max-w-md border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileTextIcon weight="duotone" />
              </EmptyMedia>
              <EmptyTitle>No templates yet</EmptyTitle>
              <EmptyDescription>
                Create a proposal template. Blocks bind to the installed pack.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button size="sm" onClick={() => create.mutate()}>
                Create template
              </Button>
            </EmptyContent>
          </Empty>
        </div>
      ) : (
        <div className="flex flex-col gap-2 overflow-auto p-4">
          {items.map((item) => (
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
                  <span>{item.packId}</span>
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
        </div>
      )}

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
