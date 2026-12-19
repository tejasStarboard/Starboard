import { PrinterIcon } from "@phosphor-icons/react"
import { useQuery } from "@tanstack/react-query"
import {
  buildProposalModel,
  DEFAULT_PROPOSAL_TERMS,
  isProposalDocument,
  proposalSourceFromDetail,
  syncProposalCards,
  withProposalBlocks,
} from "@workspace/documents"
import {
  isProposalVisual,
  ProposalDocument,
  ProposalRoleView,
} from "@workspace/documents/proposal-view"
import { useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useLayoutEffect, useMemo, useRef, useState } from "react"

import { QuotesTopBar } from "@/components/detail/quotes-topbar"
import { A4Page } from "@/components/pdf/a4-page"
import { QuoteLetterhead } from "@/components/pdf/quote-letterhead"
import {
  TemplatePdfBlock,
  TemplatePdfPreview,
} from "@/components/pdf/template-pdf-preview"
import { getCompanyLetterhead, type CompanyLetterhead } from "@/lib/company-api"
import { quoteToBindableRecord } from "@/lib/quote-bindable-record"
import { quoteKeys } from "@/lib/quote-query-keys"
import { buildQuotePdfBlocks, QuotePdfBlockView } from "@/lib/quote-pdf-blocks"
import { packQuotePdfPages } from "@/lib/quote-pdf-paginate"
import { getQuote } from "@/lib/quotes-detail-api"
import { getInstalledPack } from "@/lib/quotes-packs-api"
import { getDefaultTemplate } from "@/lib/templates-api"

const PRINT_CLASS = "quote-pdf-print"

const FALLBACK_COMPANY: CompanyLetterhead = {
  name: "Company",
  legalName: "",
  website: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  zip: "",
  city: "",
  state: "",
  country: "",
  logoUrl: null,
}

async function waitForPreviewAssets(root: HTMLElement) {
  if (document.fonts?.ready) await document.fonts.ready
  const images = [...root.querySelectorAll("img")]
  await Promise.all(
    images.map((image) =>
      image.complete
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            image.addEventListener("load", () => resolve(), { once: true })
            image.addEventListener("error", () => resolve(), { once: true })
          })
    )
  )
}

function measureAvailableHeight(page: HTMLElement, header: HTMLElement) {
  const styles = getComputedStyle(page)
  const padding =
    Number.parseFloat(styles.paddingTop) +
    Number.parseFloat(styles.paddingBottom)
  const pageNumber = page.querySelector<HTMLElement>("[data-page-number]")
  const pageNumberSpace = pageNumber
    ? pageNumber.offsetHeight +
      Number.parseFloat(getComputedStyle(pageNumber).marginTop)
    : 0
  const headerMargin = Number.parseFloat(getComputedStyle(header).marginBottom)
  return (
    page.clientHeight -
    padding -
    header.offsetHeight -
    headerMargin -
    pageNumberSpace
  )
}

export function QuotePdfPreview({ quoteId }: { quoteId: string }) {
  const detailQuery = useQuery({
    queryKey: quoteKeys.detail(quoteId),
    queryFn: () => getQuote(quoteId),
  })
  const companyQuery = useQuery({
    queryKey: quoteKeys.company(),
    queryFn: getCompanyLetterhead,
  })
  const templateQuery = useQuery({
    queryKey: ["quotes", "templates", "default"],
    queryFn: getDefaultTemplate,
  })
  const packQuery = useQuery({
    queryKey: quoteKeys.pack(),
    queryFn: getInstalledPack,
  })

  useQueryErrorToast(detailQuery.error)
  useQueryErrorToast(companyQuery.error)

  const detail = detailQuery.data
  const company =
    companyQuery.data ?? (companyQuery.isError ? FALLBACK_COMPANY : undefined)
  const defaultTemplate = templateQuery.data
  const pack = packQuery.data
  const blocks = useMemo(
    () => (detail ? buildQuotePdfBlocks(detail) : []),
    [detail]
  )
  const measureRef = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState<number[][] | null>(null)

  useLayoutEffect(() => {
    document.documentElement.classList.add(PRINT_CLASS)
    return () => {
      document.documentElement.classList.remove(PRINT_CLASS)
    }
  }, [])

  useLayoutEffect(() => {
    const root = measureRef.current
    if (!root || !detail || !company || blocks.length === 0) return

    let cancelled = false
    void waitForPreviewAssets(root).then(() => {
      if (cancelled || !measureRef.current) return
      const page =
        measureRef.current.querySelector<HTMLElement>("[data-a4-page]")
      const header =
        measureRef.current.querySelector<HTMLElement>(
          "[data-letterhead] header"
        ) ?? measureRef.current.querySelector<HTMLElement>("[data-letterhead]")
      if (!page || !header) return

      const available = measureAvailableHeight(page, header)
      const heights = blocks.map((block) => {
        const node = measureRef.current?.querySelector<HTMLElement>(
          `[data-block="${block.id}"]`
        )
        return node?.offsetHeight ?? 0
      })
      setPages(packQuotePdfPages(blocks, heights, Math.max(available, 1)))
    })

    return () => {
      cancelled = true
    }
  }, [blocks, company, detail])

  if (detailQuery.isError) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
        This quote could not be loaded for preview.
      </div>
    )
  }

  if (
    detail &&
    company &&
    !templateQuery.isPending &&
    defaultTemplate &&
    isProposalDocument(defaultTemplate.document)
  ) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-muted print:h-auto print:overflow-visible print:bg-white">
        <QuotesTopBar
          className="print:hidden"
          current={{
            label: `${detail.quote.shortId} PDF`,
            className: "font-mono",
          }}
          trailing={
            <Button type="button" size="sm" onClick={() => window.print()}>
              <PrinterIcon data-icon="inline-start" />
              Print / Save PDF
            </Button>
          }
        />
        <div className="min-h-0 flex-1 overflow-auto py-8 print:overflow-visible print:p-0">
          {(() => {
            const model = buildProposalModel(
              proposalSourceFromDetail(detail),
              defaultTemplate.document.terms ?? DEFAULT_PROPOSAL_TERMS
            )
            return (
              <ProposalDocument
                model={model}
                company={company}
                blocks={syncProposalCards(
                  withProposalBlocks(defaultTemplate.document).blocks,
                  model.cards.length
                )}
                renderBlock={(block) => {
                  if (isProposalVisual(block)) {
                    return (
                      <ProposalRoleView
                        block={block}
                        model={model}
                        company={company}
                      />
                    )
                  }
                  if (!pack) return null
                  return (
                    <TemplatePdfBlock
                      block={block}
                      pack={pack}
                      record={quoteToBindableRecord(detail)}
                      letterhead={company}
                    />
                  )
                }}
              />
            )
          })()}
        </div>
      </div>
    )
  }

  if (
    detail &&
    company &&
    !templateQuery.isPending &&
    !packQuery.isPending &&
    defaultTemplate &&
    pack
  ) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-muted print:h-auto print:overflow-visible print:bg-white">
        <QuotesTopBar
          className="print:hidden"
          current={{
            label: `${detail.quote.shortId} PDF`,
            className: "font-mono",
          }}
          trailing={
            <Button type="button" size="sm" onClick={() => window.print()}>
              <PrinterIcon data-icon="inline-start" />
              Print / Save PDF
            </Button>
          }
        />
        <div className="min-h-0 flex-1 overflow-auto py-8 print:overflow-visible print:p-0">
          <TemplatePdfPreview
            document={defaultTemplate.document}
            pack={pack}
            record={quoteToBindableRecord(detail)}
            company={company}
          />
        </div>
      </div>
    )
  }

  if (
    !detail ||
    !company ||
    templateQuery.isPending ||
    (!defaultTemplate || !isProposalDocument(defaultTemplate.document)
      ? packQuery.isPending || !pages
      : false)
  ) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-muted">
        <div
          ref={measureRef}
          aria-hidden
          className="pointer-events-none absolute top-0 -left-[9999px]"
        >
          {detail && company ? (
            <div
              data-a4-page
              className="box-border h-[297mm] w-[210mm] overflow-hidden p-[20mm]"
            >
              <div data-letterhead>
                <QuoteLetterhead company={company} />
              </div>
              <div className="w-[170mm]">
                {blocks.map((block) => (
                  <div key={block.id} data-block={block.id}>
                    <QuotePdfBlockView block={block} detail={detail} />
                  </div>
                ))}
              </div>
              <p data-page-number className="mt-3 text-[10px]">
                1 / 1
              </p>
            </div>
          ) : null}
        </div>
        <QuotesTopBar current={{ label: "Loading…", className: "font-mono" }} />
        <div className="flex flex-1 justify-center overflow-auto py-8">
          <Skeleton className="h-[297mm] w-[210mm]" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-muted print:h-auto print:overflow-visible print:bg-white">
      <QuotesTopBar
        className="print:hidden"
        current={{
          label: `${detail.quote.shortId} PDF`,
          className: "font-mono",
        }}
        trailing={
          <Button type="button" size="sm" onClick={() => window.print()}>
            <PrinterIcon data-icon="inline-start" />
            Print / Save PDF
          </Button>
        }
      />

      <div className="min-h-0 flex-1 overflow-auto py-8 print:overflow-visible print:p-0">
        <div className="flex flex-col gap-8 print:gap-0">
          {pages.map((page, pageIndex) => (
            <A4Page
              key={pageIndex}
              pageNumber={pageIndex + 1}
              pageCount={pages.length}
              last={pageIndex === pages.length - 1}
            >
              <QuoteLetterhead company={company} />
              {page.map((blockIndex) => {
                const block = blocks[blockIndex]
                if (!block) return null
                return (
                  <QuotePdfBlockView
                    key={block.id}
                    block={block}
                    detail={detail}
                  />
                )
              })}
            </A4Page>
          ))}
        </div>
      </div>
    </div>
  )
}
