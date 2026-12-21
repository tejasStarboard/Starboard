import { BuildingsIcon, TrayIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useState } from "react"

import {
  RecordDetailLayout,
  useIsDesktop,
} from "@/components/editor/record-detail-layout"
import { RecordEditorFields } from "@/components/editor/record-editor-fields"
import { RecordIdentity } from "@/components/editor/record-identity"
import { RecordPropertiesPanel } from "@/components/editor/record-properties-panel"
import { OpportunityQuoteLink } from "@/components/editor/record-related"
import { useRecordEditor } from "@/hooks/use-record-editor"
import { recordTitle, type CrmBrowseKind } from "@/lib/object-config"

export function RecordEditor({
  kind,
  id,
}: {
  kind: CrmBrowseKind
  id: string
}) {
  const editor = useRecordEditor(kind, id)
  const isDesktop = useIsDesktop()
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [buyAmount, setBuyAmount] = useState("")
  const [quoteId, setQuoteId] = useState("")

  if (editor.loading || !editor.record) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <RemoteTopBar
          icon={<BuildingsIcon />}
          rootLabel="CRM"
          current={{ label: "Loading…", className: "font-mono" }}
        />
        <RecordDetailLayout
          main={
            <div className="flex h-full min-h-0 flex-col gap-4 overflow-y-auto p-4 md:p-6">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-24 w-full" />
            </div>
          }
          side={
            isDesktop ? (
              <div className="flex h-full min-h-0 flex-col gap-3 overflow-y-auto border-t p-4 lg:border-t-0 lg:border-l">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : undefined
          }
        />
      </div>
    )
  }

  const draft = editor.draft
  const title = recordTitle(draft, editor.config.titleField)
  const details = (draft.details as Record<string, unknown> | undefined) ?? {}
  const propertiesPanel = (variant: "rail" | "sheet") => (
    <RecordPropertiesPanel
      kind={kind}
      id={id}
      draft={draft}
      details={details}
      config={editor.config}
      variant={variant}
      onPatch={editor.patch}
      onPatchDetails={editor.patchDetails}
    />
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <RemoteTopBar
        icon={<BuildingsIcon />}
        rootLabel="CRM"
        current={{ label: title, className: "font-mono" }}
        trailing={
          <div className="flex items-center gap-2">
            {!isDesktop ? (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                aria-label="Open details"
                aria-expanded={detailsOpen}
                onClick={() => setDetailsOpen(true)}
              >
                <TrayIcon className="size-4" />
              </Button>
            ) : null}
            {kind === "lead" && draft.status !== "converted" ? (
              <Button
                size="sm"
                variant="outline"
                disabled={editor.converting}
                onClick={editor.convert}
              >
                Convert
              </Button>
            ) : null}
            {kind === "opportunity" ? (
              <>
                <OpportunityQuoteLink
                  quoteId={
                    typeof draft.quoteId === "string" ? draft.quoteId : null
                  }
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={editor.creatingQuote}
                  onClick={editor.createQuote}
                >
                  Create quote
                </Button>
              </>
            ) : null}
            <Button size="sm" variant="outline" onClick={editor.deactivate}>
              Deactivate
            </Button>
            <Button size="sm" disabled={editor.saving} onClick={editor.save}>
              Save
            </Button>
          </div>
        }
      />
      <RecordDetailLayout
        main={
          <div className="flex h-full min-h-0 min-w-0 flex-col gap-6 overflow-y-auto p-4 md:p-6">
            <RecordIdentity
              config={editor.config}
              draft={draft}
              onTitle={(value) => editor.patch(editor.config.titleField, value)}
            />
            <RecordEditorFields
              kind={kind}
              draft={draft}
              details={details}
              buyAmount={buyAmount}
              quoteId={quoteId}
              receiving={editor.receiving}
              applying={editor.applying}
              onBuyAmount={setBuyAmount}
              onQuoteId={setQuoteId}
              onPatch={editor.patch}
              onPatchDetails={editor.patchDetails}
              onReceive={() => editor.receive(buyAmount.trim())}
              onApply={() =>
                editor.apply(
                  quoteId.trim() ||
                    (typeof draft.quoteId === "string" ? draft.quoteId : "")
                )
              }
            />
          </div>
        }
        side={isDesktop ? propertiesPanel("rail") : undefined}
      />
      {!isDesktop ? (
        <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
          <SheetContent
            side="bottom"
            className="flex !h-[70vh] max-h-[70vh] flex-col gap-0 overflow-hidden p-0"
            showCloseButton
          >
            <SheetHeader className="shrink-0 border-b pr-12">
              <SheetTitle>Details</SheetTitle>
              <SheetDescription>
                Properties and related records for this CRM record.
              </SheetDescription>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-hidden">
              {propertiesPanel("sheet")}
            </div>
          </SheetContent>
        </Sheet>
      ) : null}
    </div>
  )
}
