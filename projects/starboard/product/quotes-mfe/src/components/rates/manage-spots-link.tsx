import { SPOT_EXTENSION_INSTALL_URL } from "@workspace/quotes/spot-link"
import { toast } from "@workspace/shell-kit"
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
import { Button } from "@workspace/ui/components/button"

import { quoteSync } from "@/lib/quote-sync"
import { openSpotPanel } from "@/lib/spot-rate-link"

/** Opens the extension's side panel. */
export function ManageSpotsLink({
  onOpened,
  onMissing,
}: {
  onOpened: () => void
  /** No extension answered. */
  onMissing: () => void
}) {
  // Chrome opens a side panel only straight from a click, so nothing may be
  // awaited before the extension is asked.
  async function manage() {
    const opening = openSpotPanel()
    // The panel opens with the quote on screen already filled in.
    quoteSync.send()
    const result = await opening
    if (result === "opened") onOpened()
    if (result === "missing") onMissing()
    if (result === "failed") {
      toast.error("Open Spot Rates from the Chrome toolbar.")
    }
  }

  return (
    <Button
      type="button"
      variant="link"
      className="h-auto p-0 font-normal text-muted-foreground underline decoration-dashed underline-offset-4 hover:text-foreground"
      onClick={() => void manage()}
    >
      Manage Carriers
    </Button>
  )
}

/** How to get the extension. Kept outside the popup that asks for it. */
export function InstallSpotRatesDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  function install() {
    window.open(SPOT_EXTENSION_INSTALL_URL, "_blank", "noopener")
    onOpenChange(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Install Spot Rates</AlertDialogTitle>
          <AlertDialogDescription>
            You need the Spot Rates extension in Chrome. After installing it,
            refresh this page.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel variant="secondary">Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={install}>Install Now</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
