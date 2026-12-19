import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { FileTextIcon } from "@phosphor-icons/react"
import { Link } from "@tanstack/react-router"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import {
  buildProposalModel,
  DEFAULT_PROPOSAL_TERMS,
  isProposalDocument,
  paletteFromPack,
  proposalBlockSize,
  proposalPalette,
  proposalSourceFromDetail,
  sampleProposalQuote,
  syncProposalCards,
  withProposalBlocks,
  type BindableRecord,
  type DocumentBlock,
  type PaletteItem,
  type TemplateDocument,
} from "@workspace/documents"
import { ProposalCanvas } from "@/components/editor/proposal-canvas"
import { ProposalPreview } from "@/components/editor/proposal-preview"
import { toast, useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useMemo, useState } from "react"

import { QuotePreviewSelect } from "@/components/editor/quote-preview-select"
import { TemplateCanvas } from "@/components/editor/template-canvas"
import { TemplateEditorLayout } from "@/components/editor/template-editor-layout"
import { TemplateInspector } from "@/components/editor/template-inspector"
import { TemplatePalette } from "@/components/editor/template-palette"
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
  updateTemplate,
} from "@/lib/templates-api"

const HEADER_HEIGHT_MM = 32

function withFittedHeader(document: TemplateDocument): TemplateDocument {
  const header = document.blocks.find(
    (block) => block.kind === "chrome" && block.chrome === "header"
  )
  if (!header || header.h >= HEADER_HEIGHT_MM) return document
  const oldBottom = header.y + header.h
  const delta = HEADER_HEIGHT_MM - header.h
  return {
    ...document,
    blocks: document.blocks.map((block) => {
      if (block.id === header.id) return { ...block, h: HEADER_HEIGHT_MM }
      if (block.y >= oldBottom) return { ...block, y: block.y + delta }
      return block
    }),
  }
}

function blockFromPalette(
  item: PaletteItem,
  x: number,
  y: number,
  page = 1
): DocumentBlock {
  return {
    id: `${item.id}-${crypto.randomUUID().slice(0, 8)}`,
    kind: item.kind,
    objectKey: item.objectKey,
    fieldKeys: item.fieldKeys,
    chrome: item.chrome,
    role: item.role,
    page,
    x,
    y,
    w: item.role
      ? proposalBlockSize(item.role).w
      : item.kind === "chrome"
        ? 190
        : 80,
    h: item.role
      ? proposalBlockSize(item.role).h
      : item.chrome === "header"
        ? 32
        : item.kind === "collection"
          ? 36
          : 24,
    repeat: item.kind === "chrome" ? "every-page" : "none",
    text:
      item.role === "title"
        ? "Proposal"
        : item.role === "price-details"
          ? "Price Details"
          : item.kind === "text"
            ? "Notes"
            : undefined,
  }
}

export function TemplateEditor({ templateId }: { templateId: string }) {
  const queryClient = useQueryClient()
  const templateQuery = useQuery({
    queryKey: ["templates", templateId],
    queryFn: () => getTemplate(templateId),
  })
  const packQuery = useQuery({
    queryKey: ["pack"],
    queryFn: getInstalledPack,
  })
  const quotesQuery = useQuery({
    queryKey: ["template-quotes"],
    queryFn: listQuoteOptions,
  })
  const letterheadQuery = useQuery({
    queryKey: ["letterhead"],
    queryFn: getCompanyLetterhead,
  })

  useQueryErrorToast(templateQuery.error)
  useQueryErrorToast(packQuery.error)
  useQueryErrorToast(letterheadQuery.error)

  const [draft, setDraft] = useState<TemplateDocument | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [quoteId, setQuoteId] = useState("")
  const quoteQuery = useQuery({
    queryKey: ["template-quote", quoteId],
    queryFn: () => getQuoteDetail(quoteId),
    enabled: Boolean(quoteId),
  })

  const pack = packQuery.data
  const record: BindableRecord = quoteQuery.data
    ? quoteToBindableRecord(quoteQuery.data)
    : sampleFreightRecord()
  const letterhead = letterheadQuery.data ?? FALLBACK_LETTERHEAD
  const rawDocument =
    draft ??
    (templateQuery.data
      ? isProposalDocument(templateQuery.data.document)
        ? withProposalBlocks(templateQuery.data.document)
        : withFittedHeader(templateQuery.data.document)
      : null)
  const proposal = rawDocument ? isProposalDocument(rawDocument) : false
  const proposalModel = proposal
    ? buildProposalModel(
        quoteQuery.data
          ? proposalSourceFromDetail(quoteQuery.data)
          : sampleProposalQuote(),
        rawDocument?.terms ?? DEFAULT_PROPOSAL_TERMS
      )
    : null
  const document =
    rawDocument && proposal && proposalModel
      ? {
          ...rawDocument,
          blocks: syncProposalCards(
            rawDocument.blocks,
            proposalModel.cards.length
          ),
        }
      : rawDocument
  const palette = useMemo(() => {
    if (!pack) return []
    const packItems = paletteFromPack(pack)
    return proposal ? [...packItems, ...proposalPalette()] : packItems
  }, [pack, proposal])
  const selected =
    document?.blocks.find((block) => block.id === selectedId) ?? null

  const save = useMutation({
    mutationFn: () => {
      if (!document) throw new Error("Nothing to save")
      return updateTemplate(templateId, { document })
    },
    onSuccess: () => {
      toast.success("Template saved")
      void queryClient.invalidateQueries({ queryKey: ["templates"] })
    },
    onError: (err: Error) => toast.error(err.message),
  })

  function patchDocument(next: TemplateDocument) {
    setDraft(next)
  }

  function changeBlock(id: string, patch: Partial<DocumentBlock>) {
    if (!document) return
    patchDocument({
      ...document,
      blocks: document.blocks.map((block) =>
        block.id === id ? { ...block, ...patch } : block
      ),
    })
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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <RemoteTopBar
        icon={<FileTextIcon />}
        rootLabel="Templates"
        rootLink={<Link to="/" />}
        current={{ label: templateQuery.data.name }}
        trailing={
          <>
            <QuotePreviewSelect
              quoteId={quoteId}
              quotes={quotesQuery.data ?? []}
              onChange={setQuoteId}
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
      {proposal && proposalModel ? (
        <TemplateEditorLayout
          left={
            <TemplatePalette
              items={palette}
              pack={pack}
              record={record}
              letterhead={letterhead}
              model={proposalModel}
              company={letterhead}
            />
          }
          center={
            <div className="h-full min-h-0 overflow-auto bg-muted">
              <ProposalPreview>
                <ProposalCanvas
                  blocks={document.blocks}
                  pack={pack}
                  record={record}
                  letterhead={letterhead}
                  model={proposalModel}
                  company={letterhead}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  onChangeBlock={changeBlock}
                  onDropItem={(payload, dropPage, x, y) => {
                    const item = palette.find((entry) => entry.id === payload)
                    if (!item) return
                    const block = blockFromPalette(item, x, y, dropPage)
                    if (item.role === "price-card") {
                      block.text = String(
                        document.blocks.filter(
                          (entry) => entry.role === "price-card"
                        ).length
                      )
                    }
                    patchDocument({
                      ...document,
                      blocks: [...document.blocks, block],
                    })
                    setSelectedId(block.id)
                  }}
                />
              </ProposalPreview>
            </div>
          }
          right={
            <div className="flex flex-col gap-3 p-3">
              <TemplateInspector
                pack={pack}
                block={selected}
                terms={document.terms ?? DEFAULT_PROPOSAL_TERMS}
                onChange={(patch) => {
                  if (selected) changeBlock(selected.id, patch)
                }}
                onTermsChange={(terms) => patchDocument({ ...document, terms })}
                onDelete={() => {
                  if (!selected) return
                  patchDocument({
                    ...document,
                    blocks: document.blocks.filter(
                      (block) => block.id !== selected.id
                    ),
                  })
                  setSelectedId(null)
                }}
              />
            </div>
          }
        />
      ) : (
        <TemplateEditorLayout
          left={
            <TemplatePalette
              items={palette}
              pack={pack}
              record={record}
              letterhead={letterhead}
              model={proposalModel}
              company={letterhead}
            />
          }
          center={
            <div className="h-full overflow-auto bg-muted py-6">
              <TemplateCanvas
                document={document}
                pack={pack}
                record={record}
                letterhead={letterhead}
                selectedId={selectedId}
                editable
                onSelect={setSelectedId}
                onChangeBlock={changeBlock}
                onDropItem={(payload, x, y) => {
                  const item = palette.find((entry) => entry.id === payload)
                  if (!item) return
                  const block = blockFromPalette(item, x, y)
                  patchDocument({
                    ...document,
                    blocks: [...document.blocks, block],
                  })
                  setSelectedId(block.id)
                }}
              />
            </div>
          }
          right={
            <div className="flex flex-col gap-3 p-3">
              <TemplateInspector
                pack={pack}
                block={selected}
                onChange={(patch) => {
                  if (selected) changeBlock(selected.id, patch)
                }}
                onDelete={() => {
                  if (!selected) return
                  patchDocument({
                    ...document,
                    blocks: document.blocks.filter(
                      (block) => block.id !== selected.id
                    ),
                  })
                  setSelectedId(null)
                }}
              />
            </div>
          }
        />
      )}
    </div>
  )
}
