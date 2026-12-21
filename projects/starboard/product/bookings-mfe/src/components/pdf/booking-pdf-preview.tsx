import { PrinterIcon } from "@phosphor-icons/react"
import { useQuery } from "@tanstack/react-query"
import { asCanvasDocument } from "@workspace/documents"
import { CanvasDocumentView } from "@workspace/documents/canvas-view"
import { useQueryErrorToast } from "@workspace/shell-kit"
import { Button } from "@workspace/ui/components/button"
import { FitWidth } from "@workspace/ui/components/fit-width"
import { RemoteTopBar } from "@workspace/ui/components/remote-top-bar"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Link } from "@tanstack/react-router"
import { BoatIcon } from "@phosphor-icons/react"

import { bookingToBindableRecord } from "@/lib/booking-bindable-record"
import { bookingKeys } from "@/lib/booking-query-keys"
import { getBooking } from "@/lib/bookings-api"
import { apiRequest } from "@workspace/api-client"
import type {
  DocumentSection,
  DocumentTemplate,
  LetterheadFields,
} from "@workspace/documents"
import type { PackCatalog } from "@workspace/quotes"

async function getCompanyLetterhead(): Promise<LetterheadFields> {
  return apiRequest<LetterheadFields>("/api/v1/settings/company")
}

async function getDefaultTemplate(): Promise<DocumentTemplate | null> {
  const body = await apiRequest<{ item: DocumentTemplate | null }>(
    "/api/v1/quotes/templates/default?packKind=booking"
  )
  return body.item
}

async function listSections(): Promise<DocumentSection[]> {
  const body = await apiRequest<{ items: DocumentSection[] }>(
    "/api/v1/quotes/templates/sections?packKind=booking"
  )
  return body.items
}

async function getInstalledPack(): Promise<PackCatalog> {
  return apiRequest<PackCatalog>("/api/v1/bookings/packs/installed")
}

export function BookingPdfPreview({ bookingId }: { bookingId: string }) {
  const bookingQuery = useQuery({
    queryKey: bookingKeys.detail(bookingId),
    queryFn: () => getBooking(bookingId),
  })
  const companyQuery = useQuery({
    queryKey: bookingKeys.letterhead(),
    queryFn: getCompanyLetterhead,
  })
  const templateQuery = useQuery({
    queryKey: bookingKeys.defaultTemplate(),
    queryFn: getDefaultTemplate,
  })
  const packQuery = useQuery({
    queryKey: bookingKeys.pack(),
    queryFn: getInstalledPack,
  })
  const sectionsQuery = useQuery({
    queryKey: bookingKeys.sections(),
    queryFn: listSections,
  })
  useQueryErrorToast(bookingQuery.error)

  const booking = bookingQuery.data?.booking
  const company = companyQuery.data
  const template = templateQuery.data
  const pack = packQuery.data

  if (
    !booking ||
    !company ||
    !template ||
    !pack ||
    bookingQuery.isPending ||
    templateQuery.isPending
  ) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <RemoteTopBar
          icon={<BoatIcon />}
          rootLabel="Bookings"
          rootLink={<Link to="/" />}
          current={{ label: "Loading…" }}
        />
        <div className="flex flex-1 justify-center overflow-auto px-3 py-4 md:py-8">
          <FitWidth>
            <Skeleton className="h-[297mm] w-[210mm]" />
          </FitWidth>
        </div>
      </div>
    )
  }

  const sections = Object.fromEntries(
    (sectionsQuery.data ?? []).map((section) => [section.id, section])
  )

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-muted print:bg-white">
      <RemoteTopBar
        className="print:hidden"
        icon={<BoatIcon />}
        rootLabel="Bookings"
        rootLink={<Link to="/" />}
        current={{
          label: `${booking.quoteShortId || "PDF"} PDF`,
          className: "font-mono",
        }}
        trailing={
          <Button type="button" size="sm" onClick={() => window.print()}>
            <PrinterIcon data-icon="inline-start" />
            Print / Save PDF
          </Button>
        }
      />
      <div className="min-h-0 flex-1 overflow-auto px-3 py-4 md:py-8">
        <FitWidth>
          <CanvasDocumentView
            document={asCanvasDocument(template.document)}
            pack={pack}
            packKind="booking"
            record={bookingToBindableRecord(booking)}
            letterhead={company}
            sections={sections}
          />
        </FitWidth>
      </div>
    </div>
  )
}
