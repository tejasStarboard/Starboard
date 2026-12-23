import type { ReactNode } from "react"

import { formatLastLogin } from "@/carriers/session-store"
import type { CarrierSession } from "@/carriers/use-carrier-sessions"

type CarrierStatusRowProps = {
  carrier: CarrierSession
  action?: ReactNode
}

export function CarrierStatusRow({ carrier, action }: CarrierStatusRowProps) {
  return (
    <li className="flex items-center justify-between gap-3 border-t border-border px-3 py-2.5 first:border-t-0">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{carrier.name}</p>
        {carrier.status === "signed_in" &&
          (carrier.lastLoginAt ? (
            <p className="mt-1 text-xs text-muted-foreground">
              Last login {formatLastLogin(carrier.lastLoginAt)}
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted-foreground">Signed in</p>
          ))}
      </div>
      {action}
    </li>
  )
}
