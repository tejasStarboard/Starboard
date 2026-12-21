import { createFileRoute } from "@tanstack/react-router"

import { RecordEditor } from "@/components/editor/record-editor"

export const Route = createFileRoute("/accounts/$accountId")({
  component: AccountRoute,
})

function AccountRoute() {
  const { accountId } = Route.useParams()
  return <RecordEditor kind="account" id={accountId} />
}
