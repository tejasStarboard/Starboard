import { createFileRoute } from "@tanstack/react-router"

import { RecordBrowse } from "@/components/browse/record-browse"

export const Route = createFileRoute("/campaigns/")({
  component: () => <RecordBrowse kind="campaign" />,
})
