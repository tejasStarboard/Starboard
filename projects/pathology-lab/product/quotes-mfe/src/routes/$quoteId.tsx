import { useQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { useQueryErrorToast } from "@workspace/shell-kit"

import { QuoteDesk } from "@/components/quote-desk"
import { getQuote } from "@/lib/quotes-api"

export const Route = createFileRoute("/$quoteId")({
  component: QuoteDetailPage,
})

function QuoteDetailPage() {
  const { quoteId } = Route.useParams()
  const quoteQuery = useQuery({
    queryKey: ["pathology-quote", quoteId],
    queryFn: () => getQuote(quoteId),
  })
  useQueryErrorToast(quoteQuery.error)

  if (quoteQuery.isLoading || !quoteQuery.data) {
    return <p className="p-4 text-sm text-muted-foreground">Loading quote…</p>
  }

  return <QuoteDesk key={quoteQuery.data.quote.id} detail={quoteQuery.data} />
}
