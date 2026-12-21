import { createFileRoute } from "@tanstack/react-router"

import { RateSearch } from "@/components/browse/rate-search"

export const Route = createFileRoute("/search")({
  component: RateSearch,
})
