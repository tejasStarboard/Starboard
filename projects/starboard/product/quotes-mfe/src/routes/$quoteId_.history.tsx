import { createFileRoute } from "@tanstack/react-router"

import { QuoteHistoryPage } from "@/components/detail/quote-history-page"

export const Route = createFileRoute("/$quoteId_/history")({
  component: QuoteHistoryRoute,
})

function QuoteHistoryRoute() {
  const { quoteId } = Route.useParams()
  return <QuoteHistoryPage quoteId={quoteId} />
}
