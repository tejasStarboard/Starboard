import { PrinterIcon } from "@phosphor-icons/react"
import { useQuery } from "@tanstack/react-query"
import { asCanvasDocument, isCanvasDocument } from "@workspace/documents"
import { CanvasDocumentView } from "@workspace/documents/canvas-view"
import { useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { FitWidth } from "@workspace/ui/components/fit-width"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { useLayoutEffect } from "react"

import { QuotesTopBar } from "@/components/detail/quotes-topbar"
import { getCompanyLetterhead, type CompanyLetterhead } from "@/lib/company-api"
import { quoteToBindableRecord } from "@/lib/quote-bindable-record"
import { quoteKeys } from "@/lib/quote-query-keys"
import { getQuote } from "@/lib/quotes-detail-api"
import { getInstalledPack } from "@/lib/quotes-packs-api"
import { getDefaultTemplate, listSections } from "@/lib/templates-api"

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
    queryKey: quoteKeys.defaultTemplate(),
    queryFn: getDefaultTemplate,
  })
  const packQuery = useQuery({
    queryKey: quoteKeys.pack(),
    queryFn: getInstalledPack,
  })
  const sectionsQuery = useQuery({
    queryKey: quoteKeys.sections(),
    queryFn: () => listSections(),
  })

  useQueryErrorToast(detailQuery.error)
  useQueryErrorToast(companyQuery.error)

  const detail = detailQuery.data
  const company =
    companyQuery.data ?? (companyQuery.isError ? FALLBACK_COMPANY : undefined)
  const defaultTemplate = templateQuery.data
  const pack = packQuery.data

  useLayoutEffect(() => {
    document.documentElement.classList.add(PRINT_CLASS)
    return () => {
      document.documentElement.classList.remove(PRINT_CLASS)
    }
  }, [])

  if (detailQuery.isError) {
    return (
      <div className="flex min-h-0 flex-1 items-center justify-center p-6 text-sm text-muted-foreground">
        This quote could not be loaded for preview.
      </div>
    )
  }

  if (
    !detail ||
    !company ||
    templateQuery.isPending ||
    packQuery.isPending ||
    sectionsQuery.isPending ||
    !defaultTemplate ||
    !pack
  ) {
    return (
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-muted">
        <QuotesTopBar current={{ label: "Loading…", className: "font-mono" }} />
        <div className="flex flex-1 justify-center overflow-auto px-3 py-4 md:py-8">
          <FitWidth>
            <Skeleton className="h-[297mm] w-[210mm]" />
          </FitWidth>
        </div>
      </div>
    )
  }

  const canvas = asCanvasDocument(defaultTemplate.document)
  const sections = Object.fromEntries(
    (sectionsQuery.data ?? []).map((section) => [section.id, section])
  )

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
      <div className="min-h-0 flex-1 overflow-auto px-3 py-4 md:py-8 print:overflow-visible print:p-0">
        <FitWidth>
          <CanvasDocumentView
            document={
              isCanvasDocument(defaultTemplate.document) ? canvas : canvas
            }
            pack={pack}
            packKind="quote"
            record={quoteToBindableRecord(detail)}
            letterhead={company}
            sections={sections}
          />
        </FitWidth>
      </div>
    </div>
  )
}
