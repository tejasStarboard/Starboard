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

export function SectionCreateDialog({
  open,
  name,
  packKind,
  collectionKey,
  collections,
  pending,
  onOpenChange,
  onName,
  onPackKind,
  onCollectionKey,
  onCreate,
}: {
  open: boolean
  name: string
  packKind: DocumentPackKind
  collectionKey: string
  collections: Array<{ key: string; label: string }>
  pending: boolean
  onOpenChange: (open: boolean) => void
  onName: (value: string) => void
  onPackKind: (value: DocumentPackKind) => void
  onCollectionKey: (value: string) => void
  onCreate: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0">
        <DialogHeader className="p-4">
          <DialogTitle>New section</DialogTitle>
        </DialogHeader>
        <Separator />
        <div className="flex flex-col gap-4 p-4">
          <Field>
            <FieldLabel htmlFor="section-name">Name</FieldLabel>
            <Input
              id="section-name"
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
          <Field>
            <FieldLabel>Collection</FieldLabel>
            <Select
              value={collectionKey}
              onValueChange={(value) => onCollectionKey(String(value))}
            >
              <SelectTrigger>
                <SelectValue>
                  {collections.find((object) => object.key === collectionKey)
                    ?.label ?? collectionKey}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {collections.map((object) => (
                  <SelectItem key={object.key} value={object.key}>
                    {object.label}
                  </SelectItem>
                ))}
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
