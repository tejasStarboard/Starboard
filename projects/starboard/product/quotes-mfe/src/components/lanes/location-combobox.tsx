import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import { useMemo, useState } from "react"

import { quietComboboxShell } from "@/components/lanes/quiet-combobox"
import {
  useLocationByCode,
  useLocationSearch,
} from "@/hooks/use-location-search"
import type { LocationOption, LocationRecord } from "@/lib/quotes-api"

type LocationComboboxProps = {
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  quiet?: boolean
  align?: "start" | "center" | "end"
  "aria-label"?: string
}

function toOption(location: LocationRecord): LocationOption {
  return {
    value: location.code,
    label: location.name,
    code: location.code,
    name: location.name,
  }
}

export function LocationCombobox({
  value,
  onValueChange,
  placeholder = "Search location or UNLOCODE…",
  className,
  disabled = false,
  quiet = false,
  align = "start",
  "aria-label": ariaLabel,
}: LocationComboboxProps) {
  const [query, setQuery] = useState("")
  const search = useLocationSearch(query)
  const items = (search.data ?? []).map(toOption)
  const hit = items.find((item) => item.value === value)
  const resolved = useLocationByCode(hit ? "" : value)
  const loading = search.isFetching

  const selected = useMemo(() => {
    if (!value) return null
    return (
      hit ??
      (resolved.data ? toOption(resolved.data) : null) ?? {
        value,
        label: value,
        code: value,
        name: value,
      }
    )
  }, [hit, resolved.data, value])

  return (
    <div {...quietComboboxShell(quiet, className)}>
      <Combobox
        items={items}
        value={selected}
        filter={null}
        onValueChange={(next) => {
          onValueChange(next?.value ?? "")
        }}
        onInputValueChange={(next) => {
          setQuery(next)
        }}
        itemToStringLabel={(item) => item?.label ?? ""}
        itemToStringValue={(item) => item?.label ?? ""}
        isItemEqualToValue={(a, b) => a.value === b.value}
        disabled={disabled}
      >
        <ComboboxInput
          placeholder={loading ? "Searching…" : placeholder}
          showTrigger={!quiet}
          showClear={!quiet && Boolean(value)}
          disabled={disabled}
          aria-label={ariaLabel}
          className="w-full"
        />
        <ComboboxContent align={align}>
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
    </div>
  )
}
