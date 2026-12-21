import { createFileRoute } from "@tanstack/react-router"

import { RecordBrowse } from "@/components/browse/record-browse"

export const Route = createFileRoute("/contacts/")({
  component: () => <RecordBrowse kind="contact" />,
})
