import type { ReactNode } from "react"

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
    <ul className="overflow-hidden border border-border">
      {carriers.map((carrier) => (
        <CarrierStatusRow
          key={carrier.id}
          carrier={carrier}
          action={renderAction(carrier)}
        />
      ))}
    </ul>
  )
}
