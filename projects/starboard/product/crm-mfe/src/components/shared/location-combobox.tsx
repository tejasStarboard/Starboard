import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import { useMemo, useRef, useState } from "react"

import { useLocationSearch } from "@/hooks/use-location-search"
import type { GeodataLocationHit } from "@/lib/geodata-api"

type LocationOption = {
  value: string
  label: string
  code: string
  name: string
}

export function LocationCombobox({
  value,
  onValueChange,
  placeholder = "Search location",
  store = "name",
  "aria-label": ariaLabel,
}: {
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  store?: "name" | "code"
  "aria-label"?: string
}) {
  const [query, setQuery] = useState(value)
  const queryRef = useRef(value)
  const pickedRef = useRef(false)
  const search = useLocationSearch(query)
  const items = (search.data ?? []).map(toOption)
  const loading = search.isFetching

  const selected = useMemo(() => {
    if (!value) return null
    return (
      items.find(
        (item) =>
          item.name.toLowerCase() === value.toLowerCase() ||
          item.code.toLowerCase() === value.toLowerCase()
      ) ?? {
        value,
        label: value,
        code: value,
        name: value,
      }
    )
  }, [items, value])

  function setQueryValue(next: string) {
    queryRef.current = next
    setQuery(next)
  }

  return (
    <Combobox
      items={items}
      value={selected}
      filter={null}
      onOpenChange={(open) => {
        if (open) {
          pickedRef.current = false
          setQueryValue(value)
          return
        }
        if (pickedRef.current) return
        const next = queryRef.current.trim()
        if (next !== value) onValueChange(next)
      }}
      onValueChange={(next) => {
        pickedRef.current = true
        onValueChange(
          store === "code" ? (next?.code ?? "") : (next?.name ?? "")
        )
      }}
      onInputValueChange={setQueryValue}
      itemToStringLabel={(item) => item?.label ?? ""}
      itemToStringValue={(item) => item?.label ?? ""}
      isItemEqualToValue={(a, b) => a.value === b.value}
    >
      <ComboboxInput
        placeholder={loading ? "Searching…" : placeholder}
        showClear={Boolean(value)}
        aria-label={ariaLabel}
        className="w-full"
      />
      <ComboboxContent>
        <ComboboxEmpty>
          {loading ? "Searching…" : "No locations found."}
        </ComboboxEmpty>
        <ComboboxList>
          {(item: LocationOption) => (
            <ComboboxItem key={item.value} value={item}>
              <span className="flex min-w-0 flex-col">
                <span className="truncate">{item.name}</span>
                <span className="truncate font-mono text-muted-foreground">
                  {item.code}
                </span>
              </span>
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  )
}

function toOption(location: GeodataLocationHit): LocationOption {
  return {
    value: location.code,
    label: location.name,
    code: location.code,
    name: location.name,
  }
}
