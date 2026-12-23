import { ReceiptIcon } from "@phosphor-icons/react"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"

export function RateOptionsEmpty({
  disabled,
  onAddRate,
  onAddManual,
}: {
  disabled: boolean
  onAddRate: () => void
  onAddManual: () => void
}) {
  return (
    <Empty className="min-h-96 border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ReceiptIcon />
        </EmptyMedia>
        <EmptyTitle>No rate options yet</EmptyTitle>
        <EmptyDescription>
          Search a carrier rate, or add a manual rate and enter the charges
          yourself.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex-row justify-center gap-2">
        <Button type="button" disabled={disabled} onClick={onAddRate}>
          Search for rates
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          onClick={onAddManual}
        >
          Add manual rate
        </Button>
      </EmptyContent>
    </Empty>
  )
}
