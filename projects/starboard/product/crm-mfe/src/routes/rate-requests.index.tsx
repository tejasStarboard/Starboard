import { createFileRoute } from "@tanstack/react-router"

import { RecordBrowse } from "@/components/browse/record-browse"

export const Route = createFileRoute("/rate-requests/")({
  component: () => <RecordBrowse kind="rate_request" />,
})
