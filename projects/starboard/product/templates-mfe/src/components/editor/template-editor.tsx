import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { FileTextIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import {
  asCanvasDocument,
  canvasTemplateDocument,
  createCanvasNode,
  createShapeNode,
  localPageY,
  migrateCanvasDocument,
  pageForY,
  refreshGroupBounds,
  type BindableRecord,
  type CanvasDocument,
  type CanvasNode,
} from "@workspace/documents"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useState } from "react"

import { CanvasInspector } from "@/components/editor/canvas-inspector"
import { CanvasSelectionInspector } from "@/components/editor/canvas-selection-inspector"
import {
  CanvasPalette,
  decodePalettePayload,
  type PalettePayload,
} from "@/components/editor/canvas-palette"
import {
  CanvasStage,
  type CanvasViewMode,
} from "@/components/editor/canvas-stage"
import { QuotePreviewSelect } from "@/components/editor/quote-preview-select"
import { useDocumentHistory } from "@/components/editor/use-document-history"
import { useTemplateSelection } from "@/components/editor/use-template-selection"
import { TemplateEditorLayout } from "@/components/editor/template-editor-layout"
import {
  bookingToBindableRecord,
  getBookingDetail,
  listBookingOptions,
  sampleBookingRecord,
} from "@/lib/booking-record"
import {
  FALLBACK_LETTERHEAD,
  getCompanyLetterhead,
  getQuoteDetail,
  listQuoteOptions,
  quoteToBindableRecord,
  sampleFreightRecord,
} from "@/lib/quote-record"
import {
  getInstalledPack,
  getTemplate,
  listSections,
  updateTemplate,
} from "@/lib/templates-api"

export function TemplateEditor({ templateId }: { templateId: string }) {
  const queryClient = useQueryClient()
  const templateQuery = useQuery({
    queryKey: ["templates", templateId],
    queryFn: () => getTemplate(templateId),
  })
  const packKind = templateQuery.data?.packKind ?? "quote"
  const packQuery = useQuery({
    queryKey: ["pack", packKind],
    queryFn: () => getInstalledPack(packKind),
    enabled: Boolean(templateQuery.data),
  })
  const sectionsQuery = useQuery({
    queryKey: ["sections", packKind],
    queryFn: () => listSections(packKind),
    enabled: Boolean(templateQuery.data),
  })
  const quotesQuery = useQuery({
    queryKey: ["template-quotes"],
    queryFn: listQuoteOptions,
    enabled: packKind === "quote",
  })
  const bookingsQuery = useQuery({
    queryKey: ["template-bookings"],
    queryFn: listBookingOptions,
    enabled: packKind === "booking",
  })
  const letterheadQuery = useQuery({
    queryKey: ["letterhead"],
    queryFn: getCompanyLetterhead,
  })

  useQueryErrorToast(templateQuery.error)
  useQueryErrorToast(packQuery.error)
  useQueryErrorToast(letterheadQuery.error)

  const [view, setView] = useState<CanvasViewMode>("unpaged")
  const [previewId, setPreviewId] = useState("")
  const quoteQuery = useQuery({
    queryKey: ["template-quote", previewId],
    queryFn: () => getQuoteDetail(previewId),
    enabled: packKind === "quote" && Boolean(previewId),
  })
  const bookingQuery = useQuery({
    queryKey: ["template-booking", previewId],
    queryFn: () => getBookingDetail(previewId),
    enabled: packKind === "booking" && Boolean(previewId),
  })

  const pack = packQuery.data
  const record: BindableRecord =
    packKind === "booking"
      ? bookingQuery.data
        ? bookingToBindableRecord(bookingQuery.data)
        : sampleBookingRecord()
      : quoteQuery.data
        ? quoteToBindableRecord(quoteQuery.data)
        : sampleFreightRecord()
  const letterhead = letterheadQuery.data ?? FALLBACK_LETTERHEAD
  const sourceDocument = templateQuery.data
    ? asCanvasDocument(templateQuery.data.document)
    : null
  const history = useDocumentHistory(sourceDocument, templateId)
  const document = history.document

  const save = useMutation({
    mutationFn: () => {
      if (!document) throw new Error("Nothing to save")
      return updateTemplate(templateId, {
        document: canvasTemplateDocument(migrateCanvasDocument(document)),
      })
    },
    onSuccess: () => {
      toast.success("Template saved")
      void queryClient.invalidateQueries({ queryKey: ["templates"] })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  const selection = useTemplateSelection({
    document,
    onDocument: history.commit,
    beginGesture: history.beginGesture,
    endGesture: history.endGesture,
  })
  const selected =
    selection.selectedIds.length === 1
      ? (document?.nodes.find((node) => node.id === selection.selectedIds[0]) ??
        null)
      : null

  function changeNode(id: string, patch: Partial<CanvasNode>) {
    if (!document) return
    history.commit({
      ...document,
      nodes: refreshGroupBounds(
        document.nodes.map((node) => {
          if (node.id !== id) return node
          const next = { ...node, ...patch }
          if (patch.repeat === "every-page") {
            next.y = localPageY(node.y)
            next.page = 1
            next.repeat = "every-page"
            return next
          }
          if (next.repeat === "every-page") {
            next.page = 1
            return next
          }
          next.y = Math.max(0, next.y)
          next.page = pageForY(next.y)
          return next
        })
      ),
    })
  }

  function addPayload(payload: PalettePayload, x = 14, y = 40) {
    if (!document) return
    let node: CanvasNode
    if (payload.type === "kind" && payload.kind === "shape") {
      node = createShapeNode(payload.shape ?? "rect", x, y)
    } else if (payload.type === "kind") {
      node = createCanvasNode(payload.kind, x, y)
    } else if (payload.type === "connector") {
      node = createCanvasNode("variable", x, y, {
        connectorId: payload.connector.id,
        format: payload.connector.format,
      })
    } else {
      node = createCanvasNode("section", x, y, {
        sectionId: payload.section.id,
      })
    }
    if (selection.enteredGroupId) node.parentId = selection.enteredGroupId
    history.commit({
      ...document,
      nodes: refreshGroupBounds([...document.nodes, node]),
    })
    selection.setSelectedIds([node.id])
  }

  if (!templateQuery.data || !pack || !document) {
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
          <Skeleton className="h-full w-72" />
        </div>
      </div>
    )
  }

  const previewItems =
    packKind === "booking"
      ? (bookingsQuery.data ?? []).map((item) => ({
          id: item.id,
          quoteNumber: item.quoteShortId || item.quoteNumber,
          customerNameSnapshot: item.customerNameSnapshot,
        }))
      : (quotesQuery.data ?? [])

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <RemoteTopBar
        icon={<FileTextIcon />}
        rootLabel="Templates"
        rootLink={<Link to="/" />}
        current={{ label: templateQuery.data.name }}
        trailing={
          <>
            <div className="flex rounded-md border p-0.5">
              <Button
                size="sm"
                variant={view === "unpaged" ? "default" : "ghost"}
                onClick={() => setView("unpaged")}
              >
                Unpaged
              </Button>
              <Button
                size="sm"
                variant={view === "paged" ? "default" : "ghost"}
                onClick={() => setView("paged")}
              >
                Paged
              </Button>
            </div>
            <QuotePreviewSelect
              quoteId={previewId}
              quotes={previewItems}
              sampleLabel={
                packKind === "booking" ? "Sample booking" : "Sample quote"
              }
              ariaLabel={
                packKind === "booking" ? "Preview booking" : "Preview quote"
              }
              onChange={setPreviewId}
            />
            <Button
              size="sm"
              onClick={() => save.mutate()}
              disabled={save.isPending}
            >
              Save
            </Button>
          </>
        }
      />
      <TemplateEditorLayout
        left={
          <CanvasPalette
            pack={pack}
            packKind={packKind}
            sections={sectionsQuery.data ?? []}
            onAdd={(payload) => addPayload(payload)}
          />
        }
        center={
          <div className="h-full min-h-0 overflow-auto bg-muted select-none">
            <CanvasStage
              document={document}
              pack={pack}
              packKind={packKind}
              record={record}
              letterhead={letterhead}
              sections={sectionsQuery.data ?? []}
              selectedIds={selection.selectedIds}
              enteredGroupId={selection.enteredGroupId}
              view={view}
              onSelect={selection.selectNode}
              onSelectIds={selection.selectIds}
              onEnterGroup={selection.enterGroup}
              onChangeNode={changeNode}
              onNudgeSelection={selection.moveSelection}
              onGestureStart={history.beginGesture}
              onGestureEnd={history.endGesture}
              onDropPayload={(raw, x, y) => {
                const payload = decodePalettePayload(raw)
                if (payload) addPayload(payload, x, y)
              }}
            />
          </div>
        }
        right={
          <div
            className="flex flex-col gap-3 p-3"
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
            {selected && selected.kind !== "group" ? (
              <CanvasInspector
                pack={pack}
                packKind={packKind}
                node={selected}
                onChange={(patch) => {
                  changeNode(selected.id, patch)
                }}
                onDelete={selection.deleteSelection}
              />
            ) : (
              <CanvasSelectionInspector
                nodes={selection.selectedNodes}
                enteredGroupId={selection.enteredGroupId}
                onGroup={selection.groupSelection}
                onUngroup={selection.ungroupSelection}
                onDelete={selection.deleteSelection}
              />
            )}
          </div>
        }
      />
    </div>
  )
}
