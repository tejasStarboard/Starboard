import { Button } from "@workspace/ui/components/button"

import type { CarrierId } from "@/carriers/catalog"
import type { CarrierSession } from "@/carriers/use-carrier-sessions"

type CarrierActionProps = {
  carrier: CarrierSession
  busy?: boolean
  onSignIn?: (carrierId: CarrierId) => void
  onSignOut?: (carrierId: CarrierId) => void
}

export function ManageCarrierAction({
  carrier,
  busy = false,
  onSignIn,
  onSignOut,
}: CarrierActionProps) {
  if (carrier.status === "signed_in") {
    return (
      <Button
        size="sm"
        variant="outline"
        disabled={busy}
        onClick={() => onSignOut?.(carrier.id)}
      >
        Sign out
      </Button>
    )
  }

  return (
    <Button size="sm" disabled={busy} onClick={() => onSignIn?.(carrier.id)}>
      Sign in
    </Button>
  )
}
