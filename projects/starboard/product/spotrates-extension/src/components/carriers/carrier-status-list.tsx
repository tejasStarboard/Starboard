import type { ReactNode } from "react"

import { ItemGroup } from "@workspace/ui/components/item"

import { CarrierStatusRow } from "@/components/carriers/carrier-status-row"
import type { CarrierSession } from "@/carriers/use-carrier-sessions"

type CarrierStatusListProps = {
  carriers: CarrierSession[]
  renderAction: (carrier: CarrierSession) => ReactNode
}

export function CarrierStatusList({
  carriers,
  renderAction,
}: CarrierStatusListProps) {
  return (
    <ItemGroup className="gap-0 overflow-hidden border border-border">
      {carriers.map((carrier) => (
        <CarrierStatusRow
          key={carrier.id}
          carrier={carrier}
          action={renderAction(carrier)}
        />
      ))}
    </ItemGroup>
  )
}
