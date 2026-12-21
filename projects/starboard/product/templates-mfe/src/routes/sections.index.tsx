import { createFileRoute } from "@tanstack/react-router"

import { SectionBrowse } from "@/components/browse/section-browse"

export const Route = createFileRoute("/sections/")({
  component: SectionBrowse,
})
