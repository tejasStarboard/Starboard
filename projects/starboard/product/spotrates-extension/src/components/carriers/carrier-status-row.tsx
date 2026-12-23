import type { ReactNode } from "react"

import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@workspace/ui/components/item"

import { formatLastLogin } from "@/carriers/session-store"
import type { CarrierSession } from "@/carriers/use-carrier-sessions"

type CarrierStatusRowProps = {
  carrier: CarrierSession
  action?: ReactNode
}

export function CarrierStatusRow({ carrier, action }: CarrierStatusRowProps) {
  return (
    <Item className="rounded-none border-x-0 border-t border-b-0 border-border first:border-t-0">
      <ItemContent>
        <ItemTitle className="text-sm">{carrier.name}</ItemTitle>
        {carrier.status === "signed_in" &&
          (carrier.lastLoginAt ? (
            <ItemDescription>
              Last login {formatLastLogin(carrier.lastLoginAt)}
            </ItemDescription>
          ) : (
            <ItemDescription>Signed in</ItemDescription>
          ))}
      </ItemContent>
      {action ? <ItemActions>{action}</ItemActions> : null}
    </Item>
  )
}
