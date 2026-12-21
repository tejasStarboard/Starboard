import { createFileRoute } from "@tanstack/react-router"

import { RecordEditor } from "@/components/editor/record-editor"

export const Route = createFileRoute("/contacts/$contactId")({
  component: ContactRoute,
})

function ContactRoute() {
  const { contactId } = Route.useParams()
  return <RecordEditor kind="contact" id={contactId} />
}
