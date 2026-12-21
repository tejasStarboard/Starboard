import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { FileTextIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import {
  createCanvasNode,
  rowConnectors,
  type CanvasNode,
} from "@workspace/documents"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import { useState } from "react"

import { CanvasInspector } from "@/components/editor/canvas-inspector"
import { EditorLoading } from "@/components/editor/editor-loading"
import { SectionBand } from "@/components/editor/section-band"
import { useDocumentHistory } from "@/components/editor/use-document-history"
import { TemplateEditorLayout } from "@/components/editor/template-editor-layout"
import { sampleBookingRecord } from "@/lib/booking-record"
import {
  FALLBACK_LETTERHEAD,
  getCompanyLetterhead,
  sampleFreightRecord,
} from "@/lib/quote-record"
import { templateKeys } from "@/lib/templates-query-keys"
import {
  getInstalledPack,
  getSection,
  updateSection,
} from "@/lib/templates-api"

export function SectionEditor({ sectionId }: { sectionId: string }) {
  const queryClient = useQueryClient()
  const sectionQuery = useQuery({
    queryKey: templateKeys.section(sectionId),
    queryFn: () => getSection(sectionId),
  })
  const packKind = sectionQuery.data?.packKind ?? "quote"
  const packQuery = useQuery({
    queryKey: templateKeys.pack(packKind),
    queryFn: () => getInstalledPack(packKind),
    enabled: Boolean(sectionQuery.data),
  })
  const letterheadQuery = useQuery({
    queryKey: templateKeys.letterhead(),
    queryFn: getCompanyLetterhead,
  })
  useQueryErrorToast(sectionQuery.error)
  useQueryErrorToast(packQuery.error)

  const [band, setBand] = useState<"header" | "row">("row")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const history = useDocumentHistory(
    sectionQuery.data?.document ?? null,
    sectionId
  )
  const document = history.document
  const pack = packQuery.data
  const letterhead = letterheadQuery.data ?? FALLBACK_LETTERHEAD
  const record =
    packKind === "booking" ? sampleBookingRecord() : sampleFreightRecord()
  const selected =
    document?.[band].find((node) => node.id === selectedId) ?? null

  const save = useMutation({
    mutationFn: () => {
      if (!document) throw new Error("Nothing to save")
      return updateSection(sectionId, { document })
    },
    onSuccess: () => {
      toast.success("Section saved")
      void queryClient.invalidateQueries({ queryKey: templateKeys.sections() })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  function changeNode(id: string, patch: Partial<CanvasNode>) {
    if (!document) return
    history.commit({
      ...document,
      [band]: document[band].map((node) =>
        node.id === id ? { ...node, ...patch } : node
      ),
    })
  }

  function addNode(node: CanvasNode) {
    if (!document) return
    history.commit({ ...document, [band]: [...document[band], node] })
    setSelectedId(node.id)
  }

  if (!sectionQuery.data || !pack || !document) {
    return <EditorLoading rootTo="/sections" showPalette={false} />
  }

  const connectors = rowConnectors(pack, sectionQuery.data.collectionKey)
  const previewRow =
    record.collections[sectionQuery.data.collectionKey]?.[0] ?? {}

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <RemoteTopBar
        icon={<FileTextIcon />}
        rootLabel="Templates"
        rootLink={<Link to="/sections" />}
        current={{ label: sectionQuery.data.name }}
        trailing={
          <Button
            size="sm"
            onClick={() => save.mutate()}
            disabled={save.isPending}
          >
            Save
          </Button>
        }
      />
      <TemplateEditorLayout
        left={
          <div className="flex h-full flex-col gap-3 p-3">
            <div className="flex gap-1">
              <Button
                size="sm"
                variant={band === "header" ? "default" : "outline"}
                onClick={() => setBand("header")}
              >
                Header
              </Button>
              <Button
                size="sm"
                variant={band === "row" ? "default" : "outline"}
                onClick={() => setBand("row")}
              >
                Row
              </Button>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => addNode(createCanvasNode("text", 4, 1))}
            >
              Add text
            </Button>
            <div className="flex flex-col gap-1 overflow-auto">
              {connectors.map((connector) => (
                <Button
                  key={connector.id}
                  size="sm"
                  variant="ghost"
                  className="justify-start"
                  onClick={() =>
                    addNode(
                      createCanvasNode("variable", 4, 1, {
                        connectorId: connector.id,
                        format: connector.format,
                        showLabel: band === "header",
                      })
                    )
                  }
                >
                  {connector.label}
                </Button>
              ))}
            </div>
          </div>
        }
        center={
          <div className="h-full overflow-auto bg-muted p-3 md:p-6">
            <SectionBand
              title="Header"
              height={document.headerHeight}
              nodes={document.header}
              pack={pack}
              packKind={packKind}
              record={record}
              letterhead={letterhead}
              selectedId={band === "header" ? selectedId : null}
              onGestureStart={history.beginGesture}
              onGestureEnd={history.endGesture}
              onSelect={(id) => {
                setBand("header")
                setSelectedId(id)
              }}
              onChange={(id, patch) => {
                setBand("header")
                history.commit({
                  ...document,
                  header: document.header.map((node) =>
                    node.id === id ? { ...node, ...patch } : node
                  ),
                })
              }}
            />
            <SectionBand
              title="Row"
              height={document.rowHeight}
              nodes={document.row}
              pack={pack}
              packKind={packKind}
              record={record}
              letterhead={letterhead}
              row={previewRow}
              selectedId={band === "row" ? selectedId : null}
              onGestureStart={history.beginGesture}
              onGestureEnd={history.endGesture}
              onSelect={(id) => {
                setBand("row")
                setSelectedId(id)
              }}
              onChange={(id, patch) => {
                setBand("row")
                history.commit({
                  ...document,
                  row: document.row.map((node) =>
                    node.id === id ? { ...node, ...patch } : node
                  ),
                })
              }}
            />
          </div>
        }
        right={
          <div
            className="p-3"
            data-editor-history=""
            onFocusCapture={history.beginGesture}
            onBlurCapture={(event) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null
                )
              ) {
                history.endGesture()
              }
            }}
          >
            <CanvasInspector
              pack={pack}
              packKind={packKind}
              collectionKey={sectionQuery.data.collectionKey}
              node={selected}
              onChange={(patch) => {
                if (selected) changeNode(selected.id, patch)
              }}
              onDelete={() => {
                if (!selected || !document) return
                history.commit({
                  ...document,
                  [band]: document[band].filter(
                    (node) => node.id !== selected.id
                  ),
                })
                setSelectedId(null)
              }}
            />
          </div>
        }
      />
    </div>
  )
}
