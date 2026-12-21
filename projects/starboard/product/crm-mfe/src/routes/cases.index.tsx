import { createFileRoute } from "@tanstack/react-router"

import { RecordBrowse } from "@/components/browse/record-browse"

export const Route = createFileRoute("/cases/")({
  component: () => <RecordBrowse kind="case" />,
})
