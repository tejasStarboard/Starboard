import type { DocumentPackKind } from "@workspace/documents"
import { Button } from "@workspace/ui/components/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components/dialog"
import { Separator } from "@workspace/ui/components/separator"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

export function TemplateCreateDialog({
  open,
  name,
  packKind,
  pending,
  onOpenChange,
  onName,
  onPackKind,
  onCreate,
}: {
  open: boolean
  name: string
  packKind: DocumentPackKind
  pending: boolean
  onOpenChange: (open: boolean) => void
  onName: (value: string) => void
  onPackKind: (value: DocumentPackKind) => void
  onCreate: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0">
        <DialogHeader className="p-4">
          <DialogTitle>New template</DialogTitle>
        </DialogHeader>
        <Separator />
        <div className="flex flex-col gap-4 p-4">
          <Field>
            <FieldLabel htmlFor="template-name">Name</FieldLabel>
            <Input
              id="template-name"
              value={name}
              onChange={(event) => onName(event.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel>Pack</FieldLabel>
            <Select
              value={packKind}
              onValueChange={(value) =>
                onPackKind(value === "booking" ? "booking" : "quote")
              }
            >
              <SelectTrigger>
                <SelectValue>
                  {packKind === "booking" ? "Bookings" : "Quotes"}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="quote">Quotes</SelectItem>
                <SelectItem value="booking">Bookings</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </div>
        <Separator />
        <DialogFooter className="p-4">
          <Button
            size="sm"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            size="sm"
            onClick={onCreate}
            disabled={pending || !name.trim()}
          >
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
