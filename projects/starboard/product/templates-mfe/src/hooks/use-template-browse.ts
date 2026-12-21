import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { DocumentPackKind, DocumentTemplate } from "@workspace/documents"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { useMemo, useState } from "react"

import { filterByNeedle, loadTemplates } from "@/lib/pack-lists"
import { templateKeys, type PackFilter } from "@/lib/templates-query-keys"
import {
  createTemplate,
  deleteTemplate,
  duplicateTemplate,
  markDefaultTemplate,
  updateTemplate,
} from "@/lib/templates-api"

export function useTemplateBrowse() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [query, setQuery] = useState("")
  const [pack, setPack] = useState<PackFilter>("all")
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState("Freight proposal")
  const [packKind, setPackKind] = useState<DocumentPackKind>("quote")
  const [renameItem, setRenameItem] = useState<DocumentTemplate | null>(null)
  const [renameName, setRenameName] = useState("")

  const templatesQuery = useQuery({
    queryKey: templateKeys.list(pack),
    queryFn: () => loadTemplates(pack),
  })
  useQueryErrorToast(templatesQuery.error)

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: templateKeys.all })

  const create = useMutation({
    mutationFn: () =>
      createTemplate({ name: name.trim() || "Untitled", packKind }),
    onSuccess: (item) => {
      setCreateOpen(false)
      void invalidate()
      void navigate({ to: "/$templateId", params: { templateId: item.id } })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const rename = useMutation({
    mutationFn: () => {
      if (!renameItem) throw new Error("Nothing to rename")
      return updateTemplate(renameItem.id, {
        name: renameName.trim() || "Untitled",
      })
    },
    onSuccess: () => {
      setRenameItem(null)
      void invalidate()
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const items = useMemo(
    () => filterByNeedle(templatesQuery.data ?? [], query, (item) => item.name),
    [query, templatesQuery.data]
  )

  function openTemplate(id: string) {
    void navigate({ to: "/$templateId", params: { templateId: id } })
  }

  function startRename(item: DocumentTemplate) {
    setRenameItem(item)
    setRenameName(item.name)
  }

  function changeCreatePack(next: DocumentPackKind) {
    setPackKind(next)
    setName(next === "booking" ? "Freight confirmation" : "Freight proposal")
  }

  function runCardAction(action: () => Promise<unknown>) {
    void action()
      .then(() => invalidate())
      .catch((err: Error) => toast.error(err.message))
  }

  return {
    query,
    setQuery,
    pack,
    setPack: (value: string) =>
      setPack(value === "booking" || value === "quote" ? value : "all"),
    items,
    loading: templatesQuery.isLoading,
    openTemplate,
    createOpen,
    setCreateOpen,
    name,
    setName,
    packKind,
    changeCreatePack,
    creating: create.isPending,
    createTemplate: () => create.mutate(),
    renameItem,
    renameName,
    setRenameName,
    startRename,
    closeRename: () => setRenameItem(null),
    renaming: rename.isPending,
    saveRename: () => rename.mutate(),
    duplicate: (id: string) => runCardAction(() => duplicateTemplate(id)),
    makeDefault: (id: string) => runCardAction(() => markDefaultTemplate(id)),
    remove: (id: string) => runCardAction(() => deleteTemplate(id)),
  }
}
