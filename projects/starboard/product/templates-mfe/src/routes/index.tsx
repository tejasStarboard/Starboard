import { createFileRoute } from "@tanstack/react-router"

import { TemplateBrowse } from "@/components/browse/template-browse"

export const Route = createFileRoute("/")({
  component: TemplateBrowse,
})
