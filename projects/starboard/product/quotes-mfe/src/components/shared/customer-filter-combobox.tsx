import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import { useMemo, useState } from "react"

import { useCustomerSearch } from "@/hooks/use-customer-search"

type CustomerFilterComboboxProps = {
  value: string
  onValueChange: (value: string) => void
  className?: string
  "aria-label"?: string
}

export function CustomerFilterCombobox({
  value,
  onValueChange,
  className,
  "aria-label": ariaLabel,
}: CustomerFilterComboboxProps) {
  const [query, setQuery] = useState("")
  const search = useCustomerSearch(query)
  const loading = search.isFetching

  const items = useMemo(() => {
    const names = search.data ?? []
    const current = value.trim()
    if (!current || names.some((name) => name === current)) return names
    return [current, ...names]
  }, [search.data, value])

  const selected = value.trim() || null

  return (
    <div className={className}>
      <Combobox
        items={items}
        value={selected}
        filter={null}
        onValueChange={(next) => {
          onValueChange(typeof next === "string" ? next : "")
          setQuery("")
        }}
        onInputValueChange={(next) => {
          setQuery(next)
        }}
        itemToStringLabel={(item) => item ?? ""}
        itemToStringValue={(item) => item ?? ""}
      >
        <ComboboxInput
          placeholder={loading ? "Searching…" : "Search customer"}
          showClear={Boolean(value)}
          aria-label={ariaLabel}
          className="w-full"
        />
        <ComboboxContent className="min-w-56">
          <ComboboxEmpty>
            {loading ? "Searching…" : "No customers found."}
          </ComboboxEmpty>
          <ComboboxList>
            {(item: string) => (
              <ComboboxItem key={item} value={item}>
                <span className="truncate">{item}</span>
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </div>
  )
}
