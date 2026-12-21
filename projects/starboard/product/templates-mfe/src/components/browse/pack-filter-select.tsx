import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"

import { packFilterLabel } from "@/lib/browse-format"
import type { PackFilter } from "@/lib/templates-query-keys"

export function PackFilterSelect({
  pack,
  onChange,
}: {
  pack: PackFilter
  onChange: (value: string) => void
}) {
  return (
    <Select value={pack} onValueChange={onChange}>
      <SelectTrigger size="sm" className="w-36">
        <SelectValue>{packFilterLabel(pack)}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All packs</SelectItem>
        <SelectItem value="quote">Quotes</SelectItem>
        <SelectItem value="booking">Bookings</SelectItem>
      </SelectContent>
    </Select>
  )
}
