import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { useMemo } from "react"

const SAMPLE = "sample"

export function QuotePreviewSelect({
  quoteId,
  quotes,
  onChange,
}: {
  quoteId: string
  quotes: Array<{
    id: string
    quoteNumber: string
    customerNameSnapshot: string | null
  }>
  onChange: (quoteId: string) => void
}) {
  const items = useMemo(
    () => [
      { value: SAMPLE, label: "Sample quote" },
      ...quotes.map((item) => ({
        value: item.id,
        label: `${item.quoteNumber} ${item.customerNameSnapshot ?? ""}`.trim(),
      })),
    ],
    [quotes]
  )

  return (
    <Select
      items={items}
      value={quoteId || SAMPLE}
      onValueChange={(value) => {
        if (value == null) return
        onChange(value === SAMPLE ? "" : String(value))
      }}
    >
      <SelectTrigger size="sm" className="max-w-56" aria-label="Preview quote">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end" alignItemWithTrigger={false}>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
