import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { FileTextIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import {
  createCanvasNode,
  resolvedNodeStyle,
  rowConnectors,
  snapMm,
  type CanvasNode,
} from "@workspace/documents"
import { CanvasNodeView } from "@workspace/documents/canvas-view"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useRef, useState } from "react"

import { CanvasInspector } from "@/components/editor/canvas-inspector"
import { CanvasTextEditor } from "@/components/editor/canvas-text-editor"
import { useDocumentHistory } from "@/components/editor/use-document-history"
import { TemplateEditorLayout } from "@/components/editor/template-editor-layout"
import { sampleBookingRecord } from "@/lib/booking-record"
import {
  FALLBACK_LETTERHEAD,
  getCompanyLetterhead,
  sampleFreightRecord,
} from "@/lib/quote-record"
import {
  getInstalledPack,
  getSection,
  updateSection,
} from "@/lib/templates-api"

export function SectionEditor({ sectionId }: { sectionId: string }) {
  const queryClient = useQueryClient()
  const sectionQuery = useQuery({
    queryKey: ["sections", sectionId],
    queryFn: () => getSection(sectionId),
  })
  const packKind = sectionQuery.data?.packKind ?? "quote"
  const packQuery = useQuery({
    queryKey: ["pack", packKind],
    queryFn: () => getInstalledPack(packKind),
    enabled: Boolean(sectionQuery.data),
  })
  const letterheadQuery = useQuery({
    queryKey: ["letterhead"],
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
      void queryClient.invalidateQueries({ queryKey: ["sections"] })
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
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <RemoteTopBar
          icon={<FileTextIcon />}
          rootLabel="Templates"
          rootLink={<Link to="/" />}
          current={{ label: "Loading…" }}
        />
        <div className="flex flex-1 gap-3 p-4">
          <Skeleton className="h-full w-60" />
          <Skeleton className="h-full flex-1" />
        </div>
      </div>
    )
  }

  const connectors = rowConnectors(pack, sectionQuery.data.collectionKey)
  const previewRow =
    record.collections[sectionQuery.data.collectionKey]?.[0] ?? {}

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <RemoteTopBar
        icon={<FileTextIcon />}
        rootLabel="Templates"
        rootLink={<Link to="/" />}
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
          <div className="h-full overflow-auto bg-muted p-6">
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

function SectionBand({
  title,
  height,
  nodes,
  pack,
  packKind,
  record,
  letterhead,
  row,
  selectedId,
  onSelect,
  onChange,
  onGestureStart,
  onGestureEnd,
}: {
  title: string
  height: number
  nodes: CanvasNode[]
  pack: Awaited<ReturnType<typeof getInstalledPack>>
  packKind: "quote" | "booking"
  record: ReturnType<typeof sampleFreightRecord>
  letterhead: typeof FALLBACK_LETTERHEAD
  row?: Record<string, unknown>
  selectedId: string | null
  onSelect: (id: string | null) => void
  onChange: (id: string, patch: Partial<CanvasNode>) => void
  onGestureStart: () => void
  onGestureEnd: () => void
}) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const textGesture = useRef(false)

  function endTextGesture() {
    if (!textGesture.current) return
    textGesture.current = false
    onGestureEnd()
  }

  return (
    <div className="mx-auto mb-4 w-[182mm]">
      <p className="mb-1 text-xs text-muted-foreground">{title}</p>
      <div
        className="relative bg-white shadow"
        style={{ height: `${height}mm` }}
        onClick={() => {
          setEditingId(null)
          onSelect(null)
        }}
      >
        {nodes.map((node) => (
          <div
            key={node.id}
            className={`absolute border ${
              editingId === node.id ? "cursor-text" : "cursor-move"
            } ${
              selectedId === node.id ? "border-sky-600" : "border-transparent"
            }`}
            style={{
              left: `${node.x}mm`,
              top: `${node.y}mm`,
              width: `${node.w}mm`,
              height: `${node.h}mm`,
            }}
            onClick={(event) => {
              event.stopPropagation()
              onSelect(node.id)
            }}
            onDoubleClick={(event) => {
              if (node.kind !== "text") return
              event.stopPropagation()
              onSelect(node.id)
              setEditingId(node.id)
            }}
            onPointerDown={(event) => {
              if (editingId === node.id) return
              const parent = event.currentTarget.parentElement
              if (!parent) return
              onGestureStart()
              const rect = parent.getBoundingClientRect()
              const startX = ((event.clientX - rect.left) / rect.width) * 182
              const dx = startX - node.x
              const move = (next: PointerEvent) => {
                const x = snapMm(
                  ((next.clientX - rect.left) / rect.width) * 182 - dx
                )
                onChange(node.id, { x: Math.max(0, x) })
              }
              const up = () => {
                window.removeEventListener("pointermove", move)
                window.removeEventListener("pointerup", up)
                onGestureEnd()
              }
              window.addEventListener("pointermove", move)
              window.addEventListener("pointerup", up)
            }}
          >
            {editingId === node.id && node.kind === "text" ? (
              <CanvasTextEditor
                node={node}
                onChange={(text) => {
                  if (!textGesture.current) {
                    textGesture.current = true
                    onGestureStart()
                  }
                  onChange(node.id, { text })
                }}
                onStyleChange={(patch) =>
                  onChange(node.id, {
                    style: { ...resolvedNodeStyle(node.style), ...patch },
                  })
                }
                onDone={() => {
                  endTextGesture()
                  setEditingId(null)
                }}
                onGestureStart={onGestureStart}
                onGestureEnd={onGestureEnd}
              />
            ) : (
              <div className="pointer-events-none relative h-full w-full">
                <CanvasNodeView
                  node={{ ...node, x: 0, y: 0 }}
                  pack={pack}
                  packKind={packKind}
                  record={record}
                  letterhead={letterhead}
                  row={row}
                />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
