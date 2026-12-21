import { createFileRoute } from "@tanstack/react-router"

import { RecordBrowse } from "@/components/browse/record-browse"

export const Route = createFileRoute("/activities/")({
  component: () => <RecordBrowse kind="activity" />,
})
