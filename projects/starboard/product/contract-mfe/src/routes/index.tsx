import { createFileRoute } from "@tanstack/react-router"

import { ContractBrowse } from "@/components/browse/contract-browse"

export const Route = createFileRoute("/")({
  component: ContractBrowse,
})
