import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"

type AddAirChargeDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Stub — Air charge fields (chargeable weight / ULD) TBD. */
export function AddAirChargeDialog({
  open,
  onOpenChange,
}: AddAirChargeDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" showCloseButton>
        <DialogHeader>
          <DialogTitle>Add Air Charge</DialogTitle>
          <DialogDescription>
            Air charge entry is not implemented yet. This dialog is a
            placeholder for chargeable-weight and ULD-based charges.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" disabled>
            Add Charge
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
