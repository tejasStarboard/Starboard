import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@workspace/ui/components/alert-dialog"

import type { CarrierSession } from "@/carriers/use-carrier-sessions"

type CarrierSignOutDialogProps = {
  carrier: CarrierSession | null
  busy?: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function CarrierSignOutDialog({
  carrier,
  busy = false,
  onCancel,
  onConfirm,
}: CarrierSignOutDialogProps) {
  return (
    <AlertDialog
      open={carrier !== null}
      onOpenChange={(open) => {
        if (!open) {
          onCancel()
        }
      }}
    >
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {carrier ? `Sign out of ${carrier.name}?` : "Sign out?"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {carrier
              ? `You’ll need to sign in again to get rates from ${carrier.name}.`
              : "You’ll need to sign in again to get rates from this carrier."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
          <AlertDialogAction disabled={busy} onClick={onConfirm}>
            Sign out
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
