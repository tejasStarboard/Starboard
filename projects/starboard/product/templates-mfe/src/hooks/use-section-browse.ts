import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import type { DocumentPackKind } from "@workspace/documents"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { useMemo, useState } from "react"

import { filterByNeedle, loadSections } from "@/lib/pack-lists"
import { templateKeys, type PackFilter } from "@/lib/templates-query-keys"
import {
  createSection,
  deleteSection,
  getInstalledPack,
} from "@/lib/templates-api"

export function useSectionBrowse() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [query, setQuery] = useState("")
  const [pack, setPack] = useState<PackFilter>("all")
  const [createOpen, setCreateOpen] = useState(false)
  const [name, setName] = useState("Charge lines")
  const [packKind, setPackKind] = useState<DocumentPackKind>("quote")
  const [collectionKey, setCollectionKey] = useState("charge")

  const sectionsQuery = useQuery({
    queryKey: templateKeys.sectionList(pack),
    queryFn: () => loadSections(pack),
  })
  const packQuery = useQuery({
    queryKey: templateKeys.pack(packKind),
    queryFn: () => getInstalledPack(packKind),
  })
  useQueryErrorToast(sectionsQuery.error)

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: templateKeys.sections() })

  const create = useMutation({
    mutationFn: () =>
      createSection({
        name: name.trim() || "Untitled section",
        collectionKey,
        packKind,
      }),
    onSuccess: (item) => {
      setCreateOpen(false)
      void invalidate()
      void navigate({
        to: "/sections/$sectionId",
        params: { sectionId: item.id },
      })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const items = useMemo(
    () =>
      filterByNeedle(
        sectionsQuery.data ?? [],
        query,
        (item) => `${item.name} ${item.collectionKey}`
      ),
    [query, sectionsQuery.data]
  )

  function openSection(id: string) {
    void navigate({
      to: "/sections/$sectionId",
      params: { sectionId: id },
    })
  }

  function changeCreatePack(next: DocumentPackKind) {
    setPackKind(next)
    setCollectionKey(next === "booking" ? "cargo" : "charge")
    setName(next === "booking" ? "Booking cargo" : "Charge lines")
  }

  function remove(id: string) {
    void deleteSection(id)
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
    loading: sectionsQuery.isLoading,
    openSection,
    createOpen,
    setCreateOpen,
    name,
    setName,
    packKind,
    changeCreatePack,
    collectionKey,
    setCollectionKey,
    collections: packQuery.data?.objects ?? [],
    creating: create.isPending,
    createSection: () => create.mutate(),
    remove,
  }
}
