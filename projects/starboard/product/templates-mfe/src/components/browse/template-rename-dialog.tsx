import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"

export function TemplateRenameDialog({
  open,
  name,
  pending,
  onOpenChange,
  onName,
  onSave,
}: {
  open: boolean
  name: string
  pending: boolean
  onOpenChange: (open: boolean) => void
  onName: (value: string) => void
  onSave: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename template</DialogTitle>
        </DialogHeader>
        <Field>
          <FieldLabel htmlFor="rename-template">Name</FieldLabel>
          <Input
            id="rename-template"
            value={name}
            onChange={(event) => onName(event.target.value)}
          />
        </Field>
        <DialogFooter>
          <Button
            size="sm"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button size="sm" onClick={onSave} disabled={pending || !name.trim()}>
            Save name
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
