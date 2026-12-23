import { createFileRoute } from "@tanstack/react-router"

import { QuotePage } from "@/components/quote/quote-page"

export const Route = createFileRoute("/")({
  component: QuotePage,
})
