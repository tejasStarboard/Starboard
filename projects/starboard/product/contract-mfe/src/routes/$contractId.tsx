import { createFileRoute } from "@tanstack/react-router"

import { ContractEditor } from "@/components/editor/contract-editor"

export const Route = createFileRoute("/$contractId")({
  component: ContractEditorRoute,
})

function ContractEditorRoute() {
  const { contractId } = Route.useParams()
  return <ContractEditor contractId={contractId} />
}
