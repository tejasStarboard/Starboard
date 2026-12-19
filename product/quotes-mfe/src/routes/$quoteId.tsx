import { createFileRoute } from "@tanstack/react-router"
import { useQueryErrorToast } from "@workspace/shell-kit"

import { QuoteDetailEditor } from "@/components/detail/quote-detail-editor"
import { QuoteDetailLoading } from "@/components/detail/quote-detail-layout"
import { quoteDetailFormKey } from "@/hooks/use-quote-draft-form"
import { useQuoteDetailQueries } from "@/hooks/use-quote-detail-queries"

export const Route = createFileRoute("/$quoteId")({
  component: QuoteDetailPage,
})

function QuoteDetailPage() {
  const { quoteId } = Route.useParams()
  const queries = useQuoteDetailQueries(quoteId)

  useQueryErrorToast(queries.error)
  useQueryErrorToast(queries.tiersError)
  useQueryErrorToast(queries.eventsError)
  useQueryErrorToast(queries.bookingsError)
  useQueryErrorToast(queries.metaError)

  if (!queries.detail) {
    return <QuoteDetailLoading />
  }

  return (
    <QuoteDetailEditor
      key={quoteDetailFormKey(queries.detail)}
      quoteId={quoteId}
      detail={queries.detail}
      events={queries.events}
      bookings={queries.bookings}
      tiers={queries.tiers}
      owners={queries.owners}
      customerOptions={queries.customerOptions}
      labelSuggestions={queries.labelSuggestions}
      defaultTierId={queries.defaultTierId}
    />
  )
}
