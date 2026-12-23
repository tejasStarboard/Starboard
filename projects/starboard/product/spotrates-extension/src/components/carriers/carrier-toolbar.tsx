import { ArrowClockwiseIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"

type CarrierToolbarProps = {
  reloadDisabled: boolean
  onReload: () => void
}

export function CarrierToolbar({
  reloadDisabled,
  onReload,
}: CarrierToolbarProps) {
  return (
    <Button
      type="button"
      size="icon"
      variant="outline"
      aria-label="Reload"
      disabled={reloadDisabled}
      onClick={onReload}
    >
      <ArrowClockwiseIcon />
    </Button>
  )
}
